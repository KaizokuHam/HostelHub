import { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../utils/api';

export default function PhotoUpload({ studentId, currentPhotoPath, onPhotoUpdated }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef(null);

  const photoUrl = currentPhotoPath 
    ? `http://localhost:5000/uploads/photos/${currentPhotoPath}`
    : null;

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Photo size must be less than 5MB');
      return;
    }

    // Validate type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Only JPG, PNG and WEBP are allowed');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const updatedStudent = await api.uploadFile(
        `/students/${studentId}/photo`, 
        file, 
        'photo', 
        setProgress
      );
      toast.success('Photo uploaded successfully');
      onPhotoUpdated(updatedStudent.photoPath);
    } catch (err) {
      toast.error(err.error || 'Failed to upload photo');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!window.confirm('Remove this photo?')) return;

    try {
      await api.delete(`/students/${studentId}/photo`);
      toast.success('Photo removed');
      onPhotoUpdated(null);
    } catch (err) {
      toast.error(err.error || 'Failed to remove photo');
    }
  };

  return (
    <div className="photo-upload-container">
      <div 
        className="photo-preview" 
        onClick={() => !uploading && fileInputRef.current?.click()}
      >
        {photoUrl ? (
          <img src={photoUrl} alt="Student" loading="lazy" />
        ) : (
          <div style={{ fontSize: '3rem', opacity: 0.2 }}>📷</div>
        )}
        
        {!uploading && (
          <div className="photo-overlay">
            <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
          </div>
        )}
      </div>

      <div className="photo-actions">
        <h3 style={{ marginBottom: '0.5rem', color: 'var(--text)' }}>Profile Photo</h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          JPG, PNG or WEBP. Max 5MB.
        </p>

        {uploading ? (
          <div style={{ width: '150px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Uploading... {progress}%</span>
            <div className="progress-bar-bg">
              <div className="progress-bar-fill" style={{ width: `${progress}%` }}></div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={() => fileInputRef.current?.click()}
            >
              {photoUrl ? 'Replace' : 'Upload'}
            </button>
            {photoUrl && (
              <button 
                type="button" 
                className="btn btn-danger" 
                onClick={handleDelete}
              >
                Remove
              </button>
            )}
          </div>
        )}
      </div>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileSelect} 
        accept="image/jpeg,image/png,image/webp" 
        style={{ display: 'none' }} 
      />
    </div>
  );
}
