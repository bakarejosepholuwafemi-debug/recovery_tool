import os
import ctypes
import subprocess
import json
import shutil
from pathlib import Path

# Windows File Attributes
FILE_ATTRIBUTE_HIDDEN = 0x2
FILE_ATTRIBUTE_SYSTEM = 0x4

def is_hidden_or_system(path):
    """Check if file is hidden or system on Windows, or starts with '.' on any platform."""
    basename = os.path.basename(path)
    if basename.startswith('.'):
        return True
    try:
        if os.name == 'nt':
            attrs = ctypes.windll.kernel32.GetFileAttributesW(str(path))
            if attrs != -1:
                return bool(attrs & (FILE_ATTRIBUTE_HIDDEN | FILE_ATTRIBUTE_SYSTEM))
    except Exception:
        pass
    return False

def get_file_category(filename):
    """Categorize file based on its extension."""
    ext = os.path.splitext(filename)[1].lower()
    
    categories = {
        'Document': ['.pdf', '.docx', '.doc', '.xlsx', '.xls', '.pptx', '.ppt', '.txt', '.csv', '.rtf', '.odt', '.md', '.html', '.css', '.js', '.py'],
        'Audio': ['.mp3', '.wav', '.m4a', '.flac', '.aac', '.ogg', '.wma', '.amr'],
        'Video': ['.mp4', '.mkv', '.avi', '.mov', '.flv', '.wmv', '.webm', '.3gp'],
        'App': ['.exe', '.msi', '.bat', '.cmd', '.sh', '.apk', '.app', '.lnk'],
        'Archive': ['.zip', '.rar', '.7z', '.tar', '.gz'],
        'Image': ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.bmp', '.ico']
    }
    
    for category, extensions in categories.items():
        if ext in extensions:
            return category
    return 'Other'

def scan_local_directory(dir_path, max_files=1000):
    """Scan a local directory for active, hidden, and system files."""
    results = []
    if not os.path.exists(dir_path):
        return results

    count = 0
    for root, dirs, files in os.walk(dir_path):
        # Prevent deep-scanning vendor folders or node_modules to keep it performant
        if any(ignored in root for ignored in ['node_modules', '.git', '__pycache__', '.venv', 'env', 'venv']):
            continue
            
        for file in files:
            full_path = os.path.join(root, file)
            try:
                stat = os.stat(full_path)
                is_hidden = is_hidden_or_system(full_path)
                category = get_file_category(file)
                
                results.append({
                    'name': file,
                    'path': full_path,
                    'size': stat.st_size,
                    'category': category,
                    'is_hidden': is_hidden,
                    'is_deleted': False,
                    'last_modified': stat.st_mtime,
                    'source': 'Local Directory'
                })
                count += 1
                if count >= max_files:
                    break
            except Exception:
                continue
        if count >= max_files:
            break
            
    return results

def scan_recycle_bin():
    """Retrieve all files currently in the Windows Recycle Bin using PowerShell."""
    ps_cmd = (
        "& { "
        "  $sh = New-Object -ComObject Shell.Application; "
        "  $bin = $sh.NameSpace(0x0a); "
        "  $items = $bin.Items(); "
        "  $res = @(); "
        "  foreach ($item in $items) { "
        "    $res += [PSCustomObject]@{ "
        "      Name = $item.Name; "
        "      Path = $item.Path; "
        "      Size = $item.Size; "
        "      DeletedDate = $bin.GetDetailsOf($item, 2); "
        "      OriginalLocation = $bin.GetDetailsOf($item, 1) "
        "    }; "
        "  }; "
        "  $res | ConvertTo-Json -Compress; "
        "}"
    )
    
    try:
        result = subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps_cmd],
            capture_output=True,
            text=True,
            check=True
        )
        output = result.stdout.strip()
        if not output:
            return []
        
        data = json.loads(output)
        raw_items = [data] if isinstance(data, dict) else data
        
        results = []
        for item in raw_items:
            name = item.get('Name', '')
            path = item.get('Path', '')
            size = item.get('Size', 0)
            deleted_date = item.get('DeletedDate', '')
            original_location = item.get('OriginalLocation', '')
            
            category = get_file_category(name)
            
            results.append({
                'name': name,
                'path': path,
                'size': size,
                'category': category,
                'is_hidden': False,
                'is_deleted': True,
                'deleted_date': deleted_date,
                'original_location': original_location,
                'source': 'Recycle Bin'
            })
        return results
    except Exception as e:
        print("Error reading Recycle Bin:", e)
        return []

def recover_files_to_dest(files_list, dest_dir):
    """Copy selected files to the recovery destination folder."""
    os.makedirs(dest_dir, exist_ok=True)
    report = []
    
    for file_info in files_list:
        src_path = file_info.get('path')
        orig_name = file_info.get('name')
        
        if not src_path or not os.path.exists(src_path):
            report.append({
                'name': orig_name,
                'status': 'Failed',
                'error': 'Source file not found or inaccessible.'
            })
            continue
            
        # Determine destination filename
        dest_path = os.path.join(dest_dir, orig_name)
        # Avoid overwriting existing files in recovery folder
        base, ext = os.path.splitext(orig_name)
        counter = 1
        while os.path.exists(dest_path):
            dest_path = os.path.join(dest_dir, f"{base}_{counter}{ext}")
            counter += 1
            
        try:
            if os.path.isdir(src_path):
                shutil.copytree(src_path, dest_path)
            else:
                shutil.copy2(src_path, dest_path)
                
            report.append({
                'name': orig_name,
                'status': 'Success',
                'recovered_path': dest_path,
                'size': os.path.getsize(dest_path) if os.path.isfile(dest_path) else 0
            })
        except Exception as e:
            report.append({
                'name': orig_name,
                'status': 'Failed',
                'error': str(e)
            })
            
    return report

def restore_recycle_bin_file_inplace(recycle_path, original_location, name):
    """Restore a Recycle Bin item to its original location using COM, falling back to manual copy."""
    # Try COM first
    escaped_path = recycle_path.replace("\\", "\\\\").replace("'", "''")
    ps_cmd = (
        f"$sh = New-Object -ComObject Shell.Application; "
        f"$bin = $sh.NameSpace(0x0a); "
        f"$items = $bin.Items(); "
        f"$item = $items | Where-Object {{ $_.Path -eq '{escaped_path}' }}; "
        f"if ($item) {{ $item.InvokeVerb('Restore'); 'Success' }} else {{ 'NotFound' }}"
    )
    try:
        result = subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps_cmd],
            capture_output=True,
            text=True,
            check=True
        )
        output = result.stdout.strip()
        if "Success" in output:
            return True, "Restored via COM Recycle Bin API"
    except Exception as e:
        print("COM restore error, falling back to manual copy:", e)

    # Fallback: Manual copy
    if not original_location or not recycle_path:
        return False, "COM restore failed and original location metadata was not available."
        
    try:
        os.makedirs(original_location, exist_ok=True)
        dest_path = os.path.join(original_location, name)
        
        # If file already exists, avoid overwriting blindly by backing it up
        if os.path.exists(dest_path):
            base, ext = os.path.splitext(name)
            counter = 1
            while os.path.exists(os.path.join(original_location, f"{base}_restored_{counter}{ext}")):
                counter += 1
            dest_path = os.path.join(original_location, f"{base}_restored_{counter}{ext}")

        if os.path.isdir(recycle_path):
            shutil.copytree(recycle_path, dest_path)
        else:
            shutil.copy2(recycle_path, dest_path)
            
        # Try to delete from Recycle Bin manually after successful copy
        try:
            if os.path.isdir(recycle_path):
                shutil.rmtree(recycle_path)
            else:
                os.remove(recycle_path)
        except Exception:
            pass # Non-critical if we fail to remove it from recycle bin physical directory
            
        return True, f"Recovered manually to original location: {dest_path}"
    except Exception as e:
        return False, f"Failed to restore manually: {str(e)}"

def unhide_file_inplace(file_path):
    """Restore a hidden file by clearing its Hidden and System attributes on Windows."""
    try:
        if os.name == 'nt':
            # Set attributes to NORMAL (0x80)
            FILE_ATTRIBUTE_NORMAL = 0x80
            res = ctypes.windll.kernel32.SetFileAttributesW(str(file_path), FILE_ATTRIBUTE_NORMAL)
            if res != 0:
                return True, "File visibility restored successfully (Attributes set to NORMAL)"
            else:
                err = ctypes.GetLastError()
                return False, f"Failed to set file attributes, kernel error code: {err}"
        else:
            # On Unix, remove leading dot if name starts with '.'
            dir_name = os.path.dirname(file_path)
            base_name = os.path.basename(file_path)
            if base_name.startswith('.'):
                new_base_name = base_name.lstrip('.')
                new_path = os.path.join(dir_name, new_base_name)
                os.rename(file_path, new_path)
                return True, f"Renamed dot-file to {new_base_name}"
            return True, "File is not hidden (Unix dot-prefix not found)"
    except Exception as e:
        return False, str(e)
