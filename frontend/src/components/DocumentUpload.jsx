import { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';

export default function DocumentUpload({ studentId, documents = [], onDocumentAdded, onDocumentDeleted }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = async (file) => {
    // Check duplicates by name
    if (documents.some(doc => doc.originalName === file.name)) {
      toast.error('A document with this name already exists');
      return;
    }

    // Check size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Document size must be less than 10MB');
      return;
    }

    // Check type
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Only PDF, JPG, PNG and WEBP are allowed');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const newDoc = await api.uploadFile(
        `/students/${studentId}/documents`, 
        file, 
        'document', 
        setProgress
      );
      toast.success('Document uploaded');
      onDocumentAdded(newDoc);
    } catch (err) {
      toast.error(err.error || 'Failed to upload document');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (docId) => {
    if (!window.confirm('Delete this document?')) return;
    
    try {
      await api.delete(`/students/${studentId}/documents/${docId}`);
      toast.success('Document deleted');
      onDocumentDeleted(docId);
    } catch (err) {
      toast.error(err.error || 'Failed to delete document');
    }
  };

  const getFileIcon = (fileType) => {
    if (fileType.includes('pdf')) return '📄';
    if (fileType.includes('image')) return '🖼️';
    return '📁';
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="card" style={{ marginTop: '2rem' }}>
      <div className="card-header">
        <h2>Documents</h2>
      </div>
      <div className="card-body">
        
        {/* Upload Area */}
        <div 
          className={`document-drop-area ${isDragActive ? 'active' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => !uploading && fileInputRef.current?.click()}
          style={{ cursor: uploading ? 'default' : 'pointer' }}
        >
          <input 
            ref={fileInputRef}
            type="file" 
            style={{ display: 'none' }}
            onChange={handleChange}
            accept="application/pdf,image/jpeg,image/png,image/webp"
          />
          
          {uploading ? (
            <div>
              <p style={{ color: 'var(--primary)', fontWeight: '600' }}>Uploading... {progress}%</p>
              <div className="progress-bar-bg" style={{ maxWidth: '300px', margin: '1rem auto' }}>
                <div className="progress-bar-fill" style={{ width: `${progress}%` }}></div>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>📥</div>
              <h3 style={{ color: 'var(--text)', marginBottom: '0.5rem' }}>Click or drag a file to upload</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Supported formats: PDF, JPG, PNG, WEBP (Max 10MB)
              </p>
            </div>
          )}
        </div>

        {/* Document List */}
        {documents.length > 0 ? (
          <div className="table-container" style={{ marginTop: '1.5rem' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Size</th>
                  <th>Uploaded</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{ fontSize: '1.25rem' }}>{getFileIcon(doc.fileType)}</span>
                        <div>
                          <p style={{ fontWeight: '500', color: 'var(--text)' }}>{doc.originalName}</p>
                        </div>
                      </div>
                    </td>
                    <td>{formatSize(doc.fileSize)}</td>
                    <td>{new Date(doc.uploadDate).toLocaleDateString()}</td>
                    <td style={{ textAlign: 'right' }}>
                      <a 
                        href={`http://localhost:5000/uploads/documents/${doc.fileName}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-ghost btn-icon" 
                        title="Preview"
                      >
                        👁️
                      </a>
                      <a 
                        href={`http://localhost:5000/uploads/documents/${doc.fileName}`}
                        download={doc.originalName}
                        className="btn btn-ghost btn-icon" 
                        title="Download"
                      >
                        ⬇️
                      </a>
                      <button 
                        type="button"
                        className="btn btn-ghost btn-icon" 
                        title="Delete"
                        onClick={() => handleDelete(doc.id)}
                        style={{ color: 'var(--danger)' }}
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '1.5rem' }}>
            No documents uploaded yet.
          </p>
        )}

      </div>
    </div>
  );
}
