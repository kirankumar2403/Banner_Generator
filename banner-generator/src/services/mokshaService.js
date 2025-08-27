import axios from 'axios';

// Create an axios instance with direct connection to the backend
const api = axios.create({
  baseURL: 'http://localhost:5000', // Direct connection to backend
  headers: {
    'Content-Type': 'application/json',
  }
});

// Then use this api instance for your requests
export const generateImageFromPrompt = async (prompt) => {
  try {
    const response = await api.post('/generate', { prompt });
    return response.data;
  } catch (error) {
    console.error('Error generating image:', error);
    throw error;
  }
};

export const getUserDesigns = async (userId) => {
  try {
    const response = await api.get(`/user-designs/${userId}`);
    return response.data.designs || [];
  } catch (error) {
    console.error('Error fetching user designs:', error);
    return [];
  }
};

export const saveGeneratedImage = async (imageData) => {
  try {
    const response = await api.post('/save-image', imageData);
    return response.data;
  } catch (error) {
    console.error('Error saving image:', error);
    throw error;
  }
};