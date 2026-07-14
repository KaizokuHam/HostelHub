// In dev mode, Vite proxies /api to localhost:5000 so relative URLs work.
// In the packaged Electron app, the page loads from file:// or app:// so we need the full URL.
export const API_URL = (window.location.protocol === 'file:' || window.location.protocol === 'app:') ? 'http://localhost:5000/api' : '/api';

export function redirectToRoute(route) {
  window.location.hash = route;
}

async function customFetch(endpoint, options = {}) {
  const method = options.method || 'GET';
  const response = await fetch(`${API_URL}${endpoint}`, options);
  try {
    const responseClone = response.clone();
    const responseBody = await responseClone.text();
    window.__lastApiCall = {
      url: `${API_URL}${endpoint}`,
      method,
      status: response.status,
      responseBody
    };
  } catch (err) {}
  return response;
}

export function processJsonResponse(json) {
  if (json && json.success !== undefined) {
    const target = json.data !== undefined && json.data !== null ? json.data : {};
    // Copy all properties except data to the target as non-enumerable properties
    Object.keys(json).forEach(key => {
      if (key !== 'data') {
        try {
          Object.defineProperty(target, key, {
            value: json[key],
            writable: true,
            configurable: true,
            enumerable: false
          });
        } catch (e) {
          target[key] = json[key];
        }
      }
    });
    return target;
  }
  return json;
}

export const api = {
  get: async (endpoint) => {
    const token = localStorage.getItem('hostel_token');
    const response = await customFetch(endpoint, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('hostel_token');
        redirectToRoute('/login');
      }
      const errorData = await response.json().catch(() => ({ message: 'An error occurred' }));
      if (response.status === 503 && errorData.setupRequired) {
        redirectToRoute('/setup');
      }
      return Promise.reject(errorData);
    }

    const json = await response.json();
    return processJsonResponse(json);
  },

  post: async (endpoint, data) => {
    const token = localStorage.getItem('hostel_token');
    const response = await customFetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'An error occurred' }));
      if (response.status === 503 && errorData.setupRequired) {
        redirectToRoute('/setup');
      }
      return Promise.reject(errorData);
    }

    const json = await response.json();
    return processJsonResponse(json);
  },

  put: async (endpoint, data) => {
    const token = localStorage.getItem('hostel_token');
    const response = await customFetch(endpoint, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'An error occurred' }));
      if (response.status === 503 && errorData.setupRequired) {
        redirectToRoute('/setup');
      }
      return Promise.reject(errorData);
    }

    const json = await response.json();
    return processJsonResponse(json);
  },

  patch: async (endpoint, data) => {
    const token = localStorage.getItem('hostel_token');
    const response = await customFetch(endpoint, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'An error occurred' }));
      if (response.status === 503 && errorData.setupRequired) {
        redirectToRoute('/setup');
      }
      return Promise.reject(errorData);
    }

    const json = await response.json();
    return processJsonResponse(json);
  },

  delete: async (endpoint) => {
    const token = localStorage.getItem('hostel_token');
    const response = await customFetch(endpoint, {
      method: 'DELETE',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'An error occurred' }));
      if (response.status === 503 && errorData.setupRequired) {
        redirectToRoute('/setup');
      }
      return Promise.reject(errorData);
    }

    const json = await response.json();
    return processJsonResponse(json);
  },

  uploadFile: async (endpoint, file, fieldName = 'file', onProgress) => {
    return new Promise((resolve, reject) => {
      const token = localStorage.getItem('hostel_token');
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append(fieldName, file);

      xhr.open('POST', `${API_URL}${endpoint}`);
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const percentComplete = Math.round((event.loaded / event.total) * 100);
          onProgress(percentComplete);
        }
      };

      xhr.onload = () => {
        window.__lastApiCall = {
          url: `${API_URL}${endpoint}`,
          method: 'POST',
          status: xhr.status,
          responseBody: xhr.responseText
        };
        if (xhr.status >= 200 && xhr.status < 300) {
          const json = JSON.parse(xhr.response);
          resolve(processJsonResponse(json));
        } else {
          try {
            const error = JSON.parse(xhr.response);
            reject(error);
          } catch (e) {
            reject({ message: 'Upload failed' });
          }
        }
      };

      xhr.onerror = () => reject({ message: 'Network error during upload' });
      xhr.send(formData);
    });
  },

  download: async (endpoint, filename) => {
    const token = localStorage.getItem('hostel_token');
    const response = await customFetch(endpoint, {
      method: 'GET',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });

    if (!response.ok) {
      throw new Error('Download failed');
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }
};

export default api;
