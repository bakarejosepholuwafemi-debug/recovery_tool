from django.urls import path
from . import views

urlpatterns = [
    path('scan', views.start_scan_view, name='start_scan'),
    path('recover', views.recover_files_view, name='recover_files'),
    path('restore', views.restore_inplace_view, name='restore_inplace'),
    path('history', views.get_history_view, name='get_history'),
]
