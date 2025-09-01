import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { uploadImage } from '../services/cloudinary';

const DropzoneUploader = ({ onUploadComplete, maxFiles = 5 }) => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [uploadedImages, setUploadedImages] = useState([]);

  const onDrop = useCallback(acceptedFiles => {
    // Filter out files that exceed the limit
    const newFiles = [...files, ...acceptedFiles].slice(0, maxFiles);
    setFiles(newFiles);
  }, [files, maxFiles]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif']
    },
    maxSize: 5242880, // 5MB
  });

  const removeFile = (index) => {
    const newFiles = [...files];
    newFiles.splice(index, 1);
    setFiles(newFiles);
  };

  const uploadFiles = async () => {
    if (files.length === 0) return;
    
    setUploading(true);
    const uploadedUrls = [...uploadedImages];
    
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Update progress
        setUploadProgress(prev => ({
          ...prev,
          [i]: 0
        }));
        
        // Upload to Cloudinary
        const result = await uploadImage(file);
        
        // Update progress
        setUploadProgress(prev => ({
          ...prev,
          [i]: 100
        }));
        
        uploadedUrls.push(result);
      }
      
      setUploadedImages(uploadedUrls);
      setFiles([]);
      setUploadProgress({});
      
      // Call the callback with uploaded URLs
      if (onUploadComplete) {
        onUploadComplete(uploadedUrls);
      }
      
    } catch (error) {
      console.error('Error uploading files:', error);
      alert('Failed to upload some images. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="w-full">
      <div 
        {...getRootProps()} 
        className={`p-6 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
          isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-gray-50'
        }`}
      >
        <input {...getInputProps()} />
        {isDragActive ? (
          <p className="text-center text-blue-500">Drop the files here ...</p>
        ) : (
          <p className="text-center text-gray-500">
            Drag & drop images here, or click to select files <br />
            <span className="text-xs">Max {maxFiles} files, up to 5MB each</span>
          </p>
        )}
      </div>
      
      {/* Preview */}
      {files.length > 0 && (
        <div className="mt-4">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {files.map((file, index) => (
              <div key={index} className="relative">
                <img 
                  src={URL.createObjectURL(file)} 
                  alt={`Preview ${index}`} 
                  className="h-32 w-full object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center"
                >
                  ×
                </button>
                {uploading && uploadProgress[index] !== undefined && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-200">
                    <div 
                      className="h-full bg-green-500" 
                      style={{ width: `${uploadProgress[index]}%` }}
                    ></div>
                  </div>
                )}
              </div>
            ))}
          </div>
          
          <button
            type="button"
            onClick={uploadFiles}
            disabled={uploading}
            className={`mt-4 px-4 py-2 rounded-lg text-white ${
              uploading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {uploading ? 'Uploading...' : 'Upload Files'}
          </button>
        </div>
      )}
      
      {/* Uploaded Images */}
      {uploadedImages.length > 0 && (
        <div className="mt-6">
          <h3 className="font-medium mb-2">Uploaded Images</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {uploadedImages.map((image, index) => (
              <div key={index} className="relative">
                <img 
                  src={image.url} 
                  alt={`Uploaded ${index}`} 
                  className="h-32 w-full object-cover rounded-lg"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DropzoneUploader;
