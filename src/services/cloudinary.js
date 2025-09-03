// Cloudinary service for unsigned uploads

const CLOUD_NAME = 'dp8bfdbab';
const UPLOAD_PRESET = 'cryptchat'; // Using 'cryptchat' as the upload preset

/**
 * Upload a file to Cloudinary using unsigned upload
 * @param {File} file - The file to upload
 * @returns {Promise<{success: boolean, url?: string, error?: string}>}
 */
export const uploadImage = async (file) => {
  try {
    if (!file) {
      return {
        success: false,
        error: 'No file provided'
      };
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);
    
    console.log(`Uploading to Cloudinary with preset: ${UPLOAD_PRESET}`);
    
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Cloudinary API error:', errorText);
      throw new Error(`Upload failed with status: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (data.error) {
      console.error('Cloudinary returned error:', data.error);
      throw new Error(data.error.message);
    }
    
    console.log('Upload successful, URL:', data.secure_url);
    
    return {
      success: true,
      url: data.secure_url,
      publicId: data.public_id
    };
  } catch (error) {
    console.error('Error in uploadImage:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Upload multiple images to Cloudinary
 * @param {File[]} files - An array of files to upload
 * @param {Function} onProgress - Optional callback for upload progress (index, total)
 * @returns {Promise<{success: boolean, urls?: string[], errors?: string[]}>}
 */
export const uploadMultipleImages = async (files, onProgress = null) => {
  try {
    const uploadPromises = [];
    const results = {
      success: true,
      urls: [],
      errors: []
    };
    
    for (let i = 0; i < files.length; i++) {
      const uploadPromise = uploadImage(files[i])
        .then(result => {
          if (result.success) {
            results.urls.push(result.url);
          } else {
            results.errors.push(`File ${i + 1}: ${result.error}`);
          }
          
          if (onProgress) {
            onProgress(i + 1, files.length);
          }
        });
      
      uploadPromises.push(uploadPromise);
    }
    
    await Promise.all(uploadPromises);
    
    // If we have any errors, mark the overall operation as having partial success
    if (results.errors.length > 0) {
      results.success = results.urls.length > 0;
    }
    
    return results;
  } catch (error) {
    return {
      success: false,
      errors: [error.message]
    };
  }
};

/**
 * Generate a Cloudinary URL for a thumbnail image
 * @param {string} url - The original image URL
 * @param {number} width - The desired width of the thumbnail
 * @param {number} height - The desired height of the thumbnail
 * @returns {string} - The Cloudinary URL for the thumbnail image
 */
export const generateThumbnailUrl = (url, width = 300, height = 200) => {
  if (!url) return '';
  
  // Check if it's a Cloudinary URL
  if (url.includes('cloudinary.com')) {
    // Replace the upload part with a resizing transformation
    return url.replace('/upload/', `/upload/c_fill,w_${width},h_${height}/`);
  }
  
  return url;
};

export default {
  uploadImage,
  uploadMultipleImages,
  CLOUD_NAME
};
