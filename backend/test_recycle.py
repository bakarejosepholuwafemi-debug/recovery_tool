import subprocess
import json

def get_recycle_bin_items():
    # PowerShell command to get Recycle Bin items and format them as JSON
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
        "      DeletedDate = $bin.GetDetailsOf($item, 2); " # Column index 2 is Deletion Date in Windows Recycle Bin
        "      OriginalLocation = $bin.GetDetailsOf($item, 1) " # Column index 1 is Original Location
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
        
        # Parse output
        data = json.loads(output)
        if isinstance(data, dict):
            return [data]
        return data
    except Exception as e:
        print("Error getting Recycle Bin items:", e)
        return []

if __name__ == "__main__":
    items = get_recycle_bin_items()
    print(f"Found {len(items)} items in Recycle Bin.")
    for item in items[:5]:
        print(item)
