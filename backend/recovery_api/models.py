from django.db import models

class ScanLog(models.Model):
    path = models.CharField(max_length=512)
    timestamp = models.DateTimeField(auto_now_add=True)
    total_files_found = models.IntegerField(default=0)
    scan_type = models.CharField(max_length=50) # 'Directory' or 'RecycleBin'

    def __str__(self):
        return f"Scan of {self.path} at {self.timestamp}"

class RecoveryLog(models.Model):
    original_path = models.CharField(max_length=512)
    recovered_path = models.CharField(max_length=512)
    file_name = models.CharField(max_length=256)
    file_size = models.BigIntegerField(default=0)
    file_type = models.CharField(max_length=100) # e.g. Document, Audio, Video, App, Hidden
    timestamp = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=50, default='Success')

    def __str__(self):
        return f"Recovered {self.file_name} to {self.recovered_path}"
