import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.views import View
from .models import ScanLog, RecoveryLog
from .recovery_utils import scan_local_directory, scan_recycle_bin, recover_files_to_dest, restore_recycle_bin_file_inplace, unhide_file_inplace

@csrf_exempt
def start_scan_view(request):
    """
    POST endpoint to start scanning.
    Payload: { "path": "C:\\path\\to\\scan", "scan_type": "local" | "recycle" }
    """
    if request.method != 'POST':
        return JsonResponse({'error': 'Only POST method is allowed.'}, status=405)
        
    try:
        data = json.loads(request.body)
        scan_type = data.get('scan_type', 'local')
        path_to_scan = data.get('path', '')
        
        if scan_type == 'local':
            if not path_to_scan:
                return JsonResponse({'error': 'Path is required for local scanning.'}, status=400)
            files = scan_local_directory(path_to_scan)
            scan_log = ScanLog.objects.create(
                path=path_to_scan,
                total_files_found=len(files),
                scan_type='Directory'
            )
        elif scan_type == 'recycle':
            files = scan_recycle_bin()
            scan_log = ScanLog.objects.create(
                path='Recycle Bin',
                total_files_found=len(files),
                scan_type='RecycleBin'
            )
        else:
            return JsonResponse({'error': 'Invalid scan_type. Must be local or recycle.'}, status=400)
            
        return JsonResponse({
            'status': 'Success',
            'scan_id': scan_log.id,
            'total_found': len(files),
            'files': files
        })
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON format.'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@csrf_exempt
def recover_files_view(request):
    """
    POST endpoint to recover selected files.
    Payload: { "files": [ { "name": "...", "path": "..." }, ... ], "destination": "C:\\recovery_folder" }
    """
    if request.method != 'POST':
        return JsonResponse({'error': 'Only POST method is allowed.'}, status=405)
        
    try:
        data = json.loads(request.body)
        files_to_recover = data.get('files', [])
        destination = data.get('destination', '')
        
        if not files_to_recover:
            return JsonResponse({'error': 'No files provided for recovery.'}, status=400)
        if not destination:
            return JsonResponse({'error': 'Destination directory path is required.'}, status=400)
            
        report = recover_files_to_dest(files_to_recover, destination)
        
        # Log successful recovery records to DB
        for item in report:
            if item['status'] == 'Success':
                file_info = next((f for f in files_to_recover if f.get('name') == item['name']), {})
                RecoveryLog.objects.create(
                    original_path=file_info.get('path', ''),
                    recovered_path=item['recovered_path'],
                    file_name=item['name'],
                    file_size=item['size'],
                    file_type=file_info.get('category', 'Other'),
                    status='Success'
                )
            else:
                file_info = next((f for f in files_to_recover if f.get('name') == item['name']), {})
                RecoveryLog.objects.create(
                    original_path=file_info.get('path', ''),
                    recovered_path='',
                    file_name=item['name'],
                    file_size=file_info.get('size', 0),
                    file_type=file_info.get('category', 'Other'),
                    status='Failed'
                )
                
        return JsonResponse({
            'status': 'Complete',
            'report': report
        })
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON format.'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

def get_history_view(request):
    """
    GET endpoint to retrieve scan and recovery logs.
    """
    if request.method != 'GET':
        return JsonResponse({'error': 'Only GET method is allowed.'}, status=405)
        
    scans = list(ScanLog.objects.all().order_by('-timestamp').values())
    recoveries = list(RecoveryLog.objects.all().order_by('-timestamp').values())
    
    return JsonResponse({
        'scans': scans,
        'recoveries': recoveries
    })

@csrf_exempt
def restore_inplace_view(request):
    """
    POST endpoint to restore files back to their exact original location or unhide them.
    Payload: { "files": [ { "name": "...", "path": "...", "is_deleted": true/false, "is_hidden": true/false, "original_location": "..." }, ... ] }
    """
    if request.method != 'POST':
        return JsonResponse({'error': 'Only POST method is allowed.'}, status=405)
        
    try:
        data = json.loads(request.body)
        files_to_restore = data.get('files', [])
        
        if not files_to_restore:
            return JsonResponse({'error': 'No files provided for restoration.'}, status=400)
            
        report = []
        for file_info in files_to_restore:
            name = file_info.get('name', '')
            path = file_info.get('path', '')
            is_deleted = file_info.get('is_deleted', False)
            is_hidden = file_info.get('is_hidden', False)
            original_location = file_info.get('original_location', '')
            
            success = False
            msg = ""
            
            if is_deleted:
                # Restore from Recycle Bin
                success, msg = restore_recycle_bin_file_inplace(path, original_location, name)
            elif is_hidden:
                # Restore hidden state in-place
                success, msg = unhide_file_inplace(path)
            else:
                # Active non-hidden file, already at original place
                success = True
                msg = "File is already active at its location."
                
            status_str = 'Success' if success else 'Failed'
            
            # Log to DB
            RecoveryLog.objects.create(
                original_path=path,
                recovered_path=original_location if is_deleted else path,
                file_name=name,
                file_size=file_info.get('size', 0),
                file_type=file_info.get('category', 'Other'),
                status=status_str
            )
            
            report.append({
                'name': name,
                'status': status_str,
                'message': msg
            })
            
        return JsonResponse({
            'status': 'Complete',
            'report': report
        })
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON format.'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

