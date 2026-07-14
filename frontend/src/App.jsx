import React, { useState, useEffect, useMemo } from 'react';
import { 
  ShieldAlert, 
  Play, 
  Folder, 
  Trash2, 
  Search, 
  RefreshCw, 
  FileText, 
  FileAudio, 
  FileVideo, 
  Cpu, 
  HardDrive, 
  Archive, 
  Image, 
  CheckCircle, 
  Info, 
  FolderOpen, 
  History,
  FileCode
} from 'lucide-react';

const API_BASE = 'http://127.0.0.1:8000/api';

// Fallback mock files in case backend is not reached yet
const MOCK_FILES = [
  { name: "Annual_Report_2025_Draft.docx", path: "C:\\Users\\bakar\\Documents\\Annual_Report_2025_Draft.docx", size: 2450000, category: "Document", is_hidden: false, is_deleted: true, deleted_date: "2026-05-18", original_location: "C:\\Users\\bakar\\Documents" },
  { name: "Voice_Note_042.m4a", path: "C:\\Users\\bakar\\Audios\\Voice_Note_042.m4a", size: 12400000, category: "Audio", is_hidden: false, is_deleted: true, deleted_date: "2026-05-12", original_location: "C:\\Users\\bakar\\Audios" },
  { name: "Family_Vacation_Clip.mp4", path: "C:\\Users\\bakar\\Videos\\Family_Vacation_Clip.mp4", size: 84200000, category: "Video", is_hidden: false, is_deleted: true, deleted_date: "2026-05-10", original_location: "C:\\Users\\bakar\\Videos" },
  { name: ".env.production", path: "C:\\Users\\bakar\\Desktop\\PROJECTS\\.env.production", size: 852, category: "Document", is_hidden: true, is_deleted: false, last_modified: 177484930 },
  { name: "invoice_temp_copy.xlsx", path: "C:\\Users\\bakar\\Documents\\invoice_temp_copy.xlsx", size: 45000, category: "Document", is_hidden: false, is_deleted: true, deleted_date: "2026-05-24", original_location: "C:\\Users\\bakar\\Documents" },
  { name: "photoshop_setup.msi", path: "C:\\Users\\bakar\\Downloads\\photoshop_setup.msi", size: 345000000, category: "App", is_hidden: false, is_deleted: false, last_modified: 177482930 },
  { name: "background_wallpaper.jpg", path: "C:\\Users\\bakar\\Pictures\\background_wallpaper.jpg", size: 4120000, category: "Image", is_hidden: false, is_deleted: false, last_modified: 177481930 },
  { name: "AppConfig.py", path: "C:\\Users\\bakar\\Desktop\\AppConfig.py", size: 1840, category: "Document", is_hidden: true, is_deleted: false, last_modified: 177480930 }
];

function App() {
  // Inputs
  const [scanType, setScanType] = useState('local'); // 'local' | 'recycle'
  const [scanPath, setScanPath] = useState('C:\\Users\\bakar\\Desktop');
  const [recoveryPath, setRecoveryPath] = useState('C:\\Users\\bakar\\Desktop\\Recovered_Files');
  
  // Scanning States
  const [isScanning, setIsScanning] = useState(false);
  const [scanPercent, setScanPercent] = useState(0);
  const [foundFiles, setFoundFiles] = useState([]);
  const [scanStatusMsg, setScanStatusMsg] = useState('System ready');
  
  // Filtering & Selection
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFiles, setSelectedFiles] = useState(new Set());
  
  // Logs & History
  const [appLogs, setAppLogs] = useState([
    { time: new Date().toLocaleTimeString(), text: "Recovery Core Engine Initialized.", type: "system" }
  ]);
  const [historyScans, setHistoryScans] = useState([]);
  const [historyRecoveries, setHistoryRecoveries] = useState([]);
  const [serverOnline, setServerOnline] = useState(false);
  
  // Recovery actions state
  const [isRecovering, setIsRecovering] = useState(false);

  // Check backend server status on mount
  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await fetch(`${API_BASE}/history`);
      if (res.ok) {
        const data = await res.json();
        setHistoryScans(data.scans || []);
        setHistoryRecoveries(data.recoveries || []);
        setServerOnline(true);
        addLog("Connected to Django backend server.", "success");
      }
    } catch (e) {
      setServerOnline(false);
      addLog("Django backend offline. Operating in simulation mode.", "system");
    }
  };

  const addLog = (text, type = 'system') => {
    setAppLogs(prev => [
      { time: new Date().toLocaleTimeString(), text, type },
      ...prev.slice(0, 49) // Keep last 50 logs
    ]);
  };

  const handleStartScan = async () => {
    setIsScanning(true);
    setScanPercent(0);
    setSelectedFiles(new Set());
    setFoundFiles([]);
    addLog(`Initiated ${scanType === 'local' ? 'Local Directory' : 'Recycle Bin'} scan...`, 'system');

    // Simulate progressive scanner percentage for premium visual effect
    const interval = setInterval(() => {
      setScanPercent(prev => {
        if (prev >= 95) {
          clearInterval(interval);
          return prev;
        }
        // Random incremental steps
        return prev + Math.floor(Math.random() * 8) + 2;
      });
    }, 150);

    try {
      let res;
      if (serverOnline) {
        const payload = {
          scan_type: scanType,
          path: scanType === 'local' ? scanPath : 'Recycle Bin'
        };
        
        res = await fetch(`${API_BASE}/scan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const data = await res.json();
          clearInterval(interval);
          setScanPercent(100);
          setFoundFiles(data.files);
          addLog(`Scan complete. Found ${data.total_found} recoverable files.`, 'success');
          fetchHistory();
        } else {
          const err = await res.json();
          throw new Error(err.error || 'Scan failed');
        }
      } else {
        // Simulation mode
        await new Promise(resolve => setTimeout(resolve, 2000));
        clearInterval(interval);
        setScanPercent(100);
        
        // Filter mock files based on scan selection
        let mockResult = [];
        if (scanType === 'recycle') {
          mockResult = MOCK_FILES.filter(f => f.is_deleted);
        } else {
          mockResult = MOCK_FILES;
        }
        setFoundFiles(mockResult);
        addLog(`[Simulation] Scan complete. Found ${mockResult.length} recoverable files.`, 'success');
      }
    } catch (e) {
      clearInterval(interval);
      setScanPercent(0);
      addLog(`Scan Error: ${e.message}`, 'error');
    } finally {
      setIsScanning(false);
    }
  };

  const handleRecover = async () => {
    if (selectedFiles.size === 0) return;
    
    setIsRecovering(true);
    addLog(`Initiating recovery of ${selectedFiles.size} selected items...`, 'system');

    const filesToRecover = foundFiles.filter(f => selectedFiles.has(f.path));
    
    try {
      if (serverOnline) {
        const payload = {
          files: filesToRecover,
          destination: recoveryPath
        };
        
        const res = await fetch(`${API_BASE}/recover`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const data = await res.json();
          let successCount = 0;
          data.report.forEach(item => {
            if (item.status === 'Success') {
              successCount++;
              addLog(`Successfully recovered: ${item.name}`, 'success');
            } else {
              addLog(`Failed to recover: ${item.name} (${item.error})`, 'error');
            }
          });
          addLog(`Recovery operations completed. ${successCount} files saved to ${recoveryPath}`, 'success');
          fetchHistory();
        } else {
          const err = await res.json();
          throw new Error(err.error || 'Recovery failed');
        }
      } else {
        // Simulation mode
        await new Promise(resolve => setTimeout(resolve, 1500));
        filesToRecover.forEach(file => {
          addLog(`[Simulation] Restored: ${file.name} to ${recoveryPath}\\${file.name}`, 'success');
        });
        addLog(`[Simulation] Recovery complete. ${filesToRecover.length} files processed.`, 'success');
      }
      setSelectedFiles(new Set());
    } catch (e) {
      addLog(`Recovery Error: ${e.message}`, 'error');
    } finally {
      setIsRecovering(false);
    }
  };

  const handleRestoreInplace = async () => {
    if (selectedFiles.size === 0) return;
    
    setIsRecovering(true);
    addLog(`Initiating in-place restoration of ${selectedFiles.size} selected items...`, 'system');

    const filesToRestore = foundFiles.filter(f => selectedFiles.has(f.path));
    
    try {
      if (serverOnline) {
        const payload = {
          files: filesToRestore
        };
        
        const res = await fetch(`${API_BASE}/restore`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const data = await res.json();
          let successCount = 0;
          data.report.forEach(item => {
            if (item.status === 'Success') {
              successCount++;
              addLog(`Successfully restored: ${item.name} (${item.message || 'Restored in-place'})`, 'success');
            } else {
              addLog(`Failed to restore: ${item.name} (${item.message || 'Restoration failed'})`, 'error');
            }
          });
          addLog(`In-place restoration completed. ${successCount} files restored.`, 'success');
          
          // Re-scan after restoration to refresh lists!
          handleStartScan();
          fetchHistory();
        } else {
          const err = await res.json();
          throw new Error(err.error || 'In-place restoration failed');
        }
      } else {
        // Simulation mode
        await new Promise(resolve => setTimeout(resolve, 1500));
        filesToRestore.forEach(file => {
          const originalLoc = file.original_location || (file.is_hidden ? file.path : 'Original Path');
          addLog(`[Simulation] Restored: ${file.name} to its original location: ${originalLoc}`, 'success');
        });
        addLog(`[Simulation] In-place restoration complete. ${filesToRestore.length} files processed.`, 'success');
        
        // Remove restored files from foundFiles in simulation mode
        const restoredPaths = new Set(filesToRestore.map(f => f.path));
        setFoundFiles(prev => prev.filter(f => !restoredPaths.has(f.path)));
      }
      setSelectedFiles(new Set());
    } catch (e) {
      addLog(`Restoration Error: ${e.message}`, 'error');
    } finally {
      setIsRecovering(false);
    }
  };

  // Helper to toggle checkbox selection
  const toggleSelectFile = (path) => {
    const updated = new Set(selectedFiles);
    if (updated.has(path)) {
      updated.delete(path);
    } else {
      updated.add(path);
    }
    setSelectedFiles(updated);
  };

  const toggleSelectAll = (filteredFiles) => {
    if (selectedFiles.size === filteredFiles.length) {
      setSelectedFiles(new Set());
    } else {
      const allPaths = filteredFiles.map(f => f.path);
      setSelectedFiles(new Set(allPaths));
    }
  };

  // Category counts mapping
  const categoryCounts = useMemo(() => {
    const counts = {
      All: foundFiles.length,
      Document: 0,
      Audio: 0,
      Video: 0,
      App: 0,
      Image: 0,
      Hidden: 0,
      Deleted: 0,
      Other: 0
    };

    foundFiles.forEach(f => {
      if (f.category in counts) {
        counts[f.category]++;
      } else {
        counts.Other++;
      }
      if (f.is_hidden) counts.Hidden++;
      if (f.is_deleted) counts.Deleted++;
    });

    return counts;
  }, [foundFiles]);

  // Filtering files
  const filteredFiles = useMemo(() => {
    return foundFiles.filter(file => {
      // 1. Category Filter
      if (selectedCategory !== 'All') {
        if (selectedCategory === 'Hidden' && !file.is_hidden) return false;
        if (selectedCategory === 'Deleted' && !file.is_deleted) return false;
        if (selectedCategory !== 'Hidden' && selectedCategory !== 'Deleted' && file.category !== selectedCategory) return false;
      }
      // 2. Search query filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesName = file.name.toLowerCase().includes(query);
        const matchesPath = file.path.toLowerCase().includes(query);
        return matchesName || matchesPath;
      }
      return true;
    });
  }, [foundFiles, selectedCategory, searchQuery]);

  // Format File Size
  const formatBytes = (bytes) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Icon selector based on file category
  const getFileIcon = (category, isHidden) => {
    if (isHidden) return <Cpu size={16} className="badge-hidden" style={{ marginRight: 6 }} />;
    switch (category) {
      case 'Document': return <FileText size={18} className="text-blue-400" style={{ color: '#4facfe' }} />;
      case 'Audio': return <FileAudio size={18} style={{ color: '#9d4edd' }} />;
      case 'Video': return <FileVideo size={18} style={{ color: '#ff007f' }} />;
      case 'Image': return <Image size={18} style={{ color: '#10b981' }} />;
      case 'App': return <FileCode size={18} style={{ color: '#f59e0b' }} />;
      default: return <Archive size={18} style={{ color: '#94a3b8' }} />;
    }
  };

  return (
    <>
      {/* Header Panel */}
      <header className="app-header glass-panel fade-in">
        <div className="brand-section">
          <ShieldAlert size={36} className="brand-icon" />
          <div>
            <h1 className="brand-title gradient-text">RETROFIT</h1>
            <p className="brand-subtitle">Professional Data Recovery & Forensics Tool</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{ textAlign: 'right' }}>
            <span className="badge" style={{ 
              background: serverOnline ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              color: serverOnline ? '#10b981' : '#ef4444',
              border: `1px solid ${serverOnline ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
            }}>
              {serverOnline ? 'LOCAL ENGINE ONLINE' : 'SIMULATION MODE'}
            </span>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              Port: 8000
            </p>
          </div>
          <button onClick={fetchHistory} className="scan-option-btn" style={{ padding: '8px' }}>
            <RefreshCw size={16} />
          </button>
        </div>
      </header>

      {/* Control Panel Grid */}
      <section className="controls-layout">
        {/* Left Side: Scan Configurations */}
        <div className="glass-panel fade-in" style={{ animationDelay: '0.1s', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontFamily: 'var(--mono)', letterSpacing: '0.5px' }}>SCAN CONFIGURATIONS</h2>
          
          <div className="control-group">
            <span className="control-label">Recovery Scan Mode</span>
            <div className="scan-options-container">
              <button 
                className={`scan-option-btn ${scanType === 'local' ? 'active' : ''}`}
                onClick={() => setScanType('local')}
              >
                <HardDrive size={16} />
                Directory Scan
              </button>
              <button 
                className={`scan-option-btn ${scanType === 'recycle' ? 'active' : ''}`}
                onClick={() => setScanType('recycle')}
              >
                <Trash2 size={16} />
                Recycle Bin
              </button>
            </div>
          </div>

          {scanType === 'local' && (
            <div className="control-group">
              <span className="control-label">Target Directory Path</span>
              <div className="input-glow-wrapper">
                <Folder size={18} className="input-icon" />
                <input 
                  type="text" 
                  value={scanPath}
                  onChange={(e) => setScanPath(e.target.value)}
                  placeholder="e.g. C:\Users\bakar\Documents"
                  className="input-field"
                />
              </div>
            </div>
          )}

          <div className="control-group">
            <span className="control-label">Output Recovery Path</span>
            <div className="input-glow-wrapper">
              <FolderOpen size={18} className="input-icon" />
              <input 
                type="text" 
                value={recoveryPath}
                onChange={(e) => setRecoveryPath(e.target.value)}
                placeholder="e.g. C:\Users\bakar\Desktop\Recovered_Files"
                className="input-field"
              />
            </div>
          </div>

          <button 
            onClick={handleStartScan}
            disabled={isScanning}
            className="btn-action"
            style={{ marginTop: 'auto' }}
          >
            {isScanning ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                ANALYZING STORAGE SENSORS...
              </>
            ) : (
              <>
                <Play size={18} />
                START TARGET DEEP SCAN
              </>
            )}
          </button>
        </div>

        {/* Right Side: Circular radar visualizer */}
        <div className="glass-panel fade-in" style={{ animationDelay: '0.2s', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <h2 style={{ fontSize: '1.1rem', fontFamily: 'var(--mono)', letterSpacing: '0.5px', alignSelf: 'flex-start' }}>DIGITAL SIGNAL PROFILER</h2>
          
          <div className="scanning-visualizer">
            <div className="radar-ring">
              <div className={`radar-sweep ${isScanning ? '' : 'paused'}`} style={{ animationPlayState: isScanning ? 'running' : 'paused' }}></div>
              <div className={`radar-sweep-secondary ${isScanning ? '' : 'paused'}`} style={{ animationPlayState: isScanning ? 'running' : 'paused' }}></div>
              <div className="radar-content">
                <span className="radar-percentage">{scanPercent}%</span>
                <span className="radar-status-label">{isScanning ? 'SCANNING' : scanPercent === 100 ? 'SUCCESS' : 'IDLE'}</span>
              </div>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-val">{categoryCounts.All}</div>
              <div className="stat-lbl">FOUND FILES</div>
            </div>
            <div className="stat-item">
              <div className="stat-val">{categoryCounts.Deleted}</div>
              <div className="stat-lbl">DELETED</div>
            </div>
            <div className="stat-item">
              <div className="stat-val">{categoryCounts.Hidden}</div>
              <div className="stat-lbl">HIDDEN</div>
            </div>
            <div className="stat-item">
              <div className="stat-val">{categoryCounts.Document + categoryCounts.Audio + categoryCounts.Video + categoryCounts.Image}</div>
              <div className="stat-lbl">MEDIA & DOCS</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main File Explorer Layout */}
      <section className="explorer-layout fade-in" style={{ animationDelay: '0.3s' }}>
        {/* Left Side: Sidebar filters */}
        <div className="glass-panel category-sidebar">
          <h3 style={{ fontSize: '0.8rem', fontFamily: 'var(--mono)', letterSpacing: '1px', color: 'var(--text-muted)', marginBottom: '8px' }}>FILE CATEGORIES</h3>
          
          <button className={`category-tab-btn ${selectedCategory === 'All' ? 'active' : ''}`} onClick={() => setSelectedCategory('All')}>
            <span>All Discovered Files</span>
            <span className="category-count">{categoryCounts.All}</span>
          </button>
          
          <button className={`category-tab-btn ${selectedCategory === 'Document' ? 'active' : ''}`} onClick={() => setSelectedCategory('Document')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><FileText size={16} /> Documents</span>
            <span className="category-count">{categoryCounts.Document}</span>
          </button>

          <button className={`category-tab-btn ${selectedCategory === 'Audio' ? 'active' : ''}`} onClick={() => setSelectedCategory('Audio')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><FileAudio size={16} /> Voice Records</span>
            <span className="category-count">{categoryCounts.Audio}</span>
          </button>

          <button className={`category-tab-btn ${selectedCategory === 'Video' ? 'active' : ''}`} onClick={() => setSelectedCategory('Video')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><FileVideo size={16} /> Videos</span>
            <span className="category-count">{categoryCounts.Video}</span>
          </button>

          <button className={`category-tab-btn ${selectedCategory === 'Image' ? 'active' : ''}`} onClick={() => setSelectedCategory('Image')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Image size={16} /> Images</span>
            <span className="category-count">{categoryCounts.Image}</span>
          </button>

          <button className={`category-tab-btn ${selectedCategory === 'App' ? 'active' : ''}`} onClick={() => setSelectedCategory('App')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Cpu size={16} /> Applications</span>
            <span className="category-count">{categoryCounts.App}</span>
          </button>

          <button className={`category-tab-btn ${selectedCategory === 'Hidden' ? 'active' : ''}`} onClick={() => setSelectedCategory('Hidden')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Info size={16} /> Hidden & System</span>
            <span className="category-count">{categoryCounts.Hidden}</span>
          </button>

          <button className={`category-tab-btn ${selectedCategory === 'Deleted' ? 'active' : ''}`} onClick={() => setSelectedCategory('Deleted')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Trash2 size={16} /> Trash / Deleted</span>
            <span className="category-count">{categoryCounts.Deleted}</span>
          </button>
        </div>

        {/* Right Side: File Table view */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', minHeight: '400px' }}>
          <div className="file-list-header">
            <div>
              <h2 style={{ fontSize: '1.2rem', fontFamily: 'var(--mono)' }}>DISCOVERED SECTORS</h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Showing {filteredFiles.length} of {foundFiles.length} files matching current profile</p>
            </div>
            
            <div className="file-search-bar">
              <Search size={16} className="search-icon" />
              <input 
                type="text" 
                placeholder="Search file name or path..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="table-wrapper">
            {filteredFiles.length > 0 ? (
              <table className="explorer-table">
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}>
                      <input 
                        type="checkbox" 
                        className="checkbox-custom"
                        checked={filteredFiles.length > 0 && selectedFiles.size === filteredFiles.length}
                        onChange={() => toggleSelectAll(filteredFiles)}
                      />
                    </th>
                    <th>File Name</th>
                    <th>Location / Original Path</th>
                    <th>File Size</th>
                    <th>Attributes</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFiles.map((file, idx) => (
                    <tr key={idx} style={{ opacity: isScanning ? 0.3 : 1 }}>
                      <td>
                        <input 
                          type="checkbox"
                          className="checkbox-custom"
                          checked={selectedFiles.has(file.path)}
                          onChange={() => toggleSelectFile(file.path)}
                        />
                      </td>
                      <td className="file-name-cell">
                        {getFileIcon(file.category, file.is_hidden)}
                        <span title={file.name}>{file.name}</span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }} title={file.path}>
                        {file.is_deleted ? (file.original_location || file.path) : file.path}
                      </td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: '0.8rem', color: 'var(--accent-blue)' }}>
                        {formatBytes(file.size)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {file.is_hidden && <span className="badge badge-hidden">HIDDEN</span>}
                          {file.is_deleted && <span className="badge badge-deleted">DELETED</span>}
                          {!file.is_hidden && !file.is_deleted && <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)' }}>ACTIVE</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <Info size={48} style={{ color: 'var(--text-muted)' }} />
                <h3>No Recoverable Files Listed</h3>
                <p>Configure a directory above and click "START TARGET DEEP SCAN" to recover items.</p>
              </div>
            )}
          </div>

          {/* Recovery Actions Box at Bottom */}
          {selectedFiles.size > 0 && (
            <div className="recovery-actions-panel glass-panel fade-in">
              <div className="selected-info">
                <CheckCircle size={20} style={{ color: 'var(--accent-cyan)' }} />
                <span>
                  Ready to recover <span className="selected-count">{selectedFiles.size}</span> selected file(s)
                </span>
              </div>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button 
                  onClick={handleRestoreInplace}
                  disabled={isRecovering}
                  className="btn-action"
                  style={{ 
                    background: 'linear-gradient(135deg, var(--accent-cyan) 0%, var(--accent-blue) 100%)',
                    color: '#040814',
                    boxShadow: '0 4px 15px rgba(0, 242, 254, 0.25)',
                    fontSize: '0.85rem',
                    padding: '0.7rem 1.4rem'
                  }}
                >
                  {isRecovering ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" style={{ marginRight: 6 }} />
                      REPAIRING SECTORS...
                    </>
                  ) : (
                    <>
                      <RefreshCw size={16} style={{ marginRight: 6 }} />
                      RESTORE TO ORIGINAL LOCATION
                    </>
                  )}
                </button>
                <button 
                  onClick={handleRecover}
                  disabled={isRecovering}
                  className="btn-action"
                  style={{ 
                    background: 'linear-gradient(135deg, var(--accent-purple) 0%, var(--accent-pink) 100%)',
                    boxShadow: '0 4px 15px rgba(157, 78, 221, 0.25)',
                    fontSize: '0.85rem',
                    padding: '0.7rem 1.4rem'
                  }}
                >
                  {isRecovering ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" style={{ marginRight: 6 }} />
                      RECONSTRUCTING SECTORS...
                    </>
                  ) : (
                    <>
                      <ShieldAlert size={16} style={{ marginRight: 6 }} />
                      RECOVER TO CUSTOM FOLDER
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bottom section: Terminal console logs and scanning logs history */}
      <section style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '1.5rem' }}>
        {/* Terminal console logs */}
        <div className="glass-panel fade-in" style={{ animationDelay: '0.4s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <h3 style={{ fontSize: '0.8rem', fontFamily: 'var(--mono)', letterSpacing: '1px', color: 'var(--text-secondary)' }}>REAL-TIME SYSTEM DIAGNOSTIC JOURNAL</h3>
            <button onClick={() => setAppLogs([])} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.7rem', cursor: 'pointer', fontFamily: 'var(--mono)' }}>CLEAR</button>
          </div>
          <div className="log-container">
            {appLogs.map((log, idx) => (
              <div key={idx} className="log-entry">
                <span className="log-time">[{log.time}]</span>
                <span className={`log-text ${log.type === 'success' ? 'log-success' : log.type === 'error' ? 'log-error' : ''}`}>
                  {log.text}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Database History log */}
        <div className="glass-panel fade-in" style={{ animationDelay: '0.4s', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '0.8rem', fontFamily: 'var(--mono)', letterSpacing: '1px', color: 'var(--text-secondary)', marginBottom: '8px' }}>SCAN JOURNAL HISTORY</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', flex: 1, maxHeight: '120px' }}>
            {historyScans.length > 0 ? (
              historyScans.slice(0, 5).map((log, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', borderBottom: '1px solid rgba(255,255,255,0.03)', paddingBottom: '4px' }}>
                  <span style={{ color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '140px' }} title={log.path}>
                    {log.path}
                  </span>
                  <span style={{ color: 'var(--accent-blue)' }}>{log.total_files_found} files</span>
                  <span style={{ color: 'var(--text-muted)' }}>{new Date(log.timestamp).toLocaleDateString()}</span>
                </div>
              ))
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textAlign: 'center', marginTop: '10px' }}>
                <History size={16} style={{ marginBottom: '4px' }} />
                <p>No past scan entries recorded</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

export default App;
