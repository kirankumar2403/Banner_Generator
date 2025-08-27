import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { getFirestore, collection, addDoc, getDocs, query, where, orderBy, 
  // eslint-disable-next-line no-unused-vars
  limit, 
  doc, deleteDoc } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
// Remove or comment out this import since it's not being used
// import MokshaImageGenerator from '../components/MokshaImageGenerator';
import { getUserDesigns } from '../services/mokshaService';

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('create');
  // eslint-disable-next-line no-unused-vars
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [designs, setDesigns] = useState([]);
  const [selectedDesign, setSelectedDesign] = useState(null);
  const [savedDesigns, setSavedDesigns] = useState([]);
  // Either use this variable or add an eslint-disable comment
  // eslint-disable-next-line no-unused-vars
  const [selectedType, setSelectedType] = useState('banner');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [generatedImages, setGeneratedImages] = useState([]);
  const [imagePrompt, setImagePrompt] = useState('');
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);
  const [customOptions, setCustomOptions] = useState({
    colors: ['#8B5CF6', '#EC4899', '#FFFFFF'],
    font: 'sans-serif',
    theme: 'modern',
    text: '',
  });

  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const db = getFirestore();
  // eslint-disable-next-line no-unused-vars
  const storage = getStorage(); // Keeping for future file upload functionality
  
  // Use useCallback to memoize the fetchSavedDesigns function
  // Add this import at the top of the file
// Move this import to the top of the file with other imports
  
  // Then modify the fetchSavedDesigns function to use our new service
  // Add this function to handle successful saves
  // eslint-disable-next-line no-unused-vars
  const handleSaveSuccess = (newDesign) => {
    console.log('New design saved:', newDesign);
    // Add the new design to the savedDesigns array
    setSavedDesigns(prevDesigns => [newDesign, ...prevDesigns]);
  };
  
  // Modify fetchSavedDesigns to include designs from Moksha API
  const fetchSavedDesigns = useCallback(async () => {
    if (!currentUser) return;
    
    try {
      setLoading(true);
      
      // Get designs from Firestore
      const designsRef = collection(db, 'designs');
      const q = query(
        designsRef, 
        where('userId', '==', currentUser.uid), 
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const firestoreDesigns = [];
      querySnapshot.forEach((doc) => {
        firestoreDesigns.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      // Get designs from Moksha API
      let mokshaDesigns = [];
      try {
        mokshaDesigns = await getUserDesigns(currentUser.uid);
        console.log('Moksha designs:', mokshaDesigns);
      } catch (err) {
        console.error('Error fetching Moksha designs:', err);
      }
      
      // Combine both sources
      const allDesigns = [...firestoreDesigns, ...mokshaDesigns];
      
      setSavedDesigns(allDesigns);
    } catch (error) {
      console.error('Error fetching designs:', error);
    } finally {
      setLoading(false);
    }
  }, [currentUser, db]);

  useEffect(() => {
    if (currentUser) {
      fetchSavedDesigns();
    }
  }, [currentUser, fetchSavedDesigns]); // Now this is safe

  // Generate a data URI for a placeholder image
  const generatePlaceholderImage = (text, bgColor = '8B5CF6', textColor = 'FFFFFF') => {
    const encodedText = encodeURIComponent(text);
    return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='400' viewBox='0 0 600 400'%3E%3Crect width='600' height='400' fill='%23${bgColor}'/%3E%3Ctext x='50%25' y='50%25' font-family='Arial' font-size='24' fill='%23${textColor}' text-anchor='middle' dominant-baseline='middle'%3E${encodedText}%3C/text%3E%3C/svg%3E`;
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  // Either use or remove this function
  // If you want to keep it, connect it to a button in the UI
  // If handleGenerateContent is not used, you can remove it or mark it with eslint-disable
  // eslint-disable-next-line no-unused-vars
  const handleGenerateContent = async (e) => {
    e.preventDefault();
    
    if (!prompt.trim()) {
      return;
    }
    
    setLoading(true);
    
    // In a real implementation, you would call an AI API here
    // For now, we'll simulate an API call with a timeout
    setTimeout(() => {
      // Mock AI-generated designs with data URI images instead of placeholder.com
      const mockDesigns = Array(6).fill().map((_, i) => ({
        id: `design-${Date.now()}-${i}`,
        type: selectedType,
        prompt,
        imageUrl: generatePlaceholderImage(`${selectedType.charAt(0).toUpperCase() + selectedType.slice(1)} ${i+1}`),
        createdAt: new Date().toISOString(),
      }));
      
      setDesigns(mockDesigns);
      setLoading(false);
    }, 2000);
  };

  const handleSaveDesign = async (design) => {
    try {
      if (!design) return;
      
      // Save to Firestore
      const docRef = await addDoc(collection(db, 'designs'), {
        userId: currentUser.uid,
        type: design.type,
        prompt: design.prompt,
        imageUrl: design.imageUrl,
        createdAt: new Date().toISOString(),
        customOptions: isCustomizing ? customOptions : null,
      });
      
      // Refresh the list of saved designs
      fetchSavedDesigns();
      
      return docRef.id;
    } catch (error) {
      console.error('Error saving design:', error);
    }
  };

  // If handleDeleteDesign is not used, you can remove it or mark it with eslint-disable
  // eslint-disable-next-line no-unused-vars
  const handleDeleteDesign = async (id) => {
    try {
      // Delete from Firestore
      await deleteDoc(doc(db, 'designs', id));
      
      // Update local state
      setSavedDesigns(savedDesigns.filter(design => design.id !== id));
    } catch (error) {
      console.error('Error deleting design:', error);
    }
  };

  const handleCustomize = (design) => {
    setSelectedDesign(design);
    setIsCustomizing(true);
  };

  const handleDownload = (design) => {
    // In a real app, you would generate a downloadable file
    alert(`Downloading ${design.type}. In a real app, this would download the file.`);
  };

  const applyCustomization = () => {
    // In a real app, this would apply the customizations to the design
    setIsCustomizing(false);
    alert('Customizations applied! In a real app, this would update the design.');
  };

  // Add a new function to handle generating multiple images
  const handleGenerateMultipleImages = async (prompt) => {
    if (!prompt.trim()) return;
    
    setIsGeneratingImages(true);
    setGeneratedImages([]);
    setImagePrompt(prompt);
    
    try {
      // Generate 6 images in parallel
      const imagePromises = Array(6).fill().map((_, i) => 
        import('../services/mokshaService').then(module => 
          module.generateImageFromPrompt(`${prompt} - variation ${i+1}`)
        )
      );
      
      const results = await Promise.all(imagePromises);
      setGeneratedImages(results.map(result => result.image_url));
    } catch (error) {
      console.error('Error generating multiple images:', error);
    } finally {
      setIsGeneratingImages(false);
    }
  };

  return (
    <div className="flex h-screen bg-gray-900 text-white">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-20'} transition-all duration-300 bg-gray-800 p-4 flex flex-col`}>
        <div className="flex items-center justify-between mb-10">
          <h1 className={`text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 ${!sidebarOpen && 'hidden'}`}>
            BannerAI
          </h1>
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)} 
            className="p-2 rounded-md bg-gray-700 hover:bg-gray-600 transition"
          >
            {sidebarOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M15.707 15.707a1 1 0 01-1.414 0l-5-5a1 1 0 010-1.414l5-5a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10.293 15.707a1 1 0 010-1.414L14.586 10l-4.293-4.293a1 1 0 111.414-1.414l5 5a1 1 0 010 1.414l-5 5a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        </div>
        
        <nav className="flex-1">
          <ul className="space-y-2">
            <li>
              <button 
                onClick={() => setActiveTab('create')}
                className={`flex items-center w-full p-3 rounded-md transition ${activeTab === 'create' ? 'bg-purple-600' : 'hover:bg-gray-700'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
                {sidebarOpen && <span>Create New</span>}
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActiveTab('saved')}
                className={`flex items-center w-full p-3 rounded-md transition ${activeTab === 'saved' ? 'bg-purple-600' : 'hover:bg-gray-700'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M7 9a2 2 0 012-2h6a2 2 0 012 2v6a2 2 0 01-2 2H9a2 2 0 01-2-2V9z" />
                  <path d="M5 3a2 2 0 00-2 2v6a2 2 0 002 2V5h8a2 2 0 00-2-2H5z" />
                </svg>
                {sidebarOpen && <span>My Designs</span>}
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActiveTab('templates')}
                className={`flex items-center w-full p-3 rounded-md transition ${activeTab === 'templates' ? 'bg-purple-600' : 'hover:bg-gray-700'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                </svg>
                {sidebarOpen && <span>Templates</span>}
              </button>
            </li>
            <li>
              <button 
                onClick={() => setActiveTab('settings')}
                className={`flex items-center w-full p-3 rounded-md transition ${activeTab === 'settings' ? 'bg-purple-600' : 'hover:bg-gray-700'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-3" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
                {sidebarOpen && <span>Settings</span>}
              </button>
            </li>
          </ul>
        </nav>
        
        <div className="mt-auto border-t border-gray-700 pt-4">
          <div className={`flex items-center ${!sidebarOpen && 'justify-center'}`}>
            <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center mr-3">
              {currentUser?.email?.charAt(0).toUpperCase() || 'U'}
            </div>
            {sidebarOpen && (
              <div className="overflow-hidden">
                <p className="text-sm truncate">{currentUser?.email || 'User'}</p>
                <button 
                  onClick={handleLogout}
                  className="text-xs text-gray-400 hover:text-white"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <header className="bg-gray-800 shadow-md py-4 px-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              {activeTab === 'create' && 'Create New Design'}
              {activeTab === 'saved' && 'My Saved Designs'}
              {activeTab === 'templates' && 'Templates Gallery'}
              {activeTab === 'settings' && 'Account Settings'}
            </h2>
            <div className="flex items-center space-x-3">
              <div className="bg-gray-700 rounded-md p-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-300" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="bg-gray-700 rounded-md p-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-300" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                </svg>
              </div>
              <div className="bg-gray-700 rounded-md p-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-300" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>
        </header>

        <main className="p-6">

          {/* Create New Design Tab */}
          {activeTab === 'create' && (
            <div>
              {isCustomizing ? (
                <div className="bg-gray-800 rounded-lg shadow-lg p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-semibold">Customize Design</h3>
                    <button 
                      onClick={() => setIsCustomizing(false)}
                      className="text-gray-400 hover:text-white"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <div className="bg-gray-700 rounded-lg overflow-hidden">
                        <img 
                          src={selectedDesign?.imageUrl || 'https://via.placeholder.com/600x400/8B5CF6/FFFFFF?text=Selected+Design'} 
                          alt="Selected design" 
                          className="w-full h-64 object-cover"
                        />
                      </div>
                      
                      <div className="mt-4 space-y-3">
                        <button 
                          onClick={() => handleDownload(selectedDesign)}
                          className="w-full py-2 bg-purple-600 hover:bg-purple-700 rounded-md font-medium transition"
                        >
                          Download Design
                        </button>
                        <button 
                          onClick={() => handleSaveDesign(selectedDesign)}
                          className="w-full py-2 bg-gray-700 hover:bg-gray-600 rounded-md font-medium transition"
                        >
                          Save to My Designs
                        </button>
                      </div>
                    </div>
                    
                    <div className="space-y-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Custom Text
                        </label>
                        <input
                          type="text"
                          value={customOptions.text}
                          onChange={(e) => setCustomOptions({...customOptions, text: e.target.value})}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white"
                          placeholder="Add text to your design"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Color Scheme
                        </label>
                        <div className="flex space-x-2">
                          {[
                            ['#8B5CF6', '#EC4899', '#FFFFFF'],
                            ['#3B82F6', '#10B981', '#F3F4F6'],
                            ['#F59E0B', '#EF4444', '#111827'],
                            ['#6366F1', '#8B5CF6', '#F3F4F6'],
                          ].map((scheme, i) => (
                            <button
                              key={i}
                              onClick={() => setCustomOptions({...customOptions, colors: scheme})}
                              className={`p-1 rounded-md ${JSON.stringify(customOptions.colors) === JSON.stringify(scheme) ? 'ring-2 ring-white' : ''}`}
                            >
                              <div className="flex">
                                {scheme.map((color, j) => (
                                  <div 
                                    key={j}
                                    className="w-6 h-6 rounded-full -mr-1 border border-gray-700"
                                    style={{ backgroundColor: color }}
                                  />
                                ))}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Font Style
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {['sans-serif', 'serif', 'monospace'].map((font) => (
                            <button
                              key={font}
                              onClick={() => setCustomOptions({...customOptions, font})}
                              className={`py-2 px-3 rounded-md text-center ${customOptions.font === font ? 'bg-purple-600' : 'bg-gray-700 hover:bg-gray-600'}`}
                            >
                              <span style={{ fontFamily: font }}>
                                {font.charAt(0).toUpperCase() + font.slice(1)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Design Theme
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {['modern', 'retro', 'minimalist'].map((theme) => (
                            <button
                              key={theme}
                              onClick={() => setCustomOptions({...customOptions, theme})}
                              className={`py-2 px-3 rounded-md ${customOptions.theme === theme ? 'bg-purple-600' : 'bg-gray-700 hover:bg-gray-600'}`}
                            >
                              {theme.charAt(0).toUpperCase() + theme.slice(1)}
                            </button>
                          ))}
                        </div>
                      </div>
                      
                      <button 
                        onClick={applyCustomization}
                        className="w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-md font-medium hover:opacity-90 transition"
                      >
                        Apply Changes
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
                    <h3 className="text-xl font-semibold mb-4">Generate New Design</h3>
                    
                    {/* Add image generation form */}
                    <div className="mb-6">
                      <label htmlFor="imagePromptInput" className="block text-sm font-medium text-gray-300 mb-2">
                        Describe the images you want to generate
                      </label>
                      <textarea
                        id="imagePromptInput"
                        value={imagePrompt}
                        onChange={(e) => setImagePrompt(e.target.value)}
                        className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white h-24"
                        placeholder="Describe in detail what you want in your images..."
                        required
                      />
                    </div>
                    
                    <div className="flex justify-end">
                      <button
                        onClick={() => handleGenerateMultipleImages(imagePrompt)}
                        disabled={isGeneratingImages || !imagePrompt.trim()}
                        className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 rounded-md font-medium hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                      >
                        {isGeneratingImages ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Generating Images...
                          </>
                        ) : (
                          <>Generate 6 Images</>
                        )}
                      </button>
                    </div>
                  </div>
                  
                  {/* Display generated images */}
                  {generatedImages.length > 0 && (
                    <div className="bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
                      <h3 className="text-xl font-semibold mb-4">Generated Images</h3>
                      <p className="text-gray-400 mb-6">Select an image to customize or download</p>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {generatedImages.map((imageUrl, index) => (
                          <div 
                            key={`generated-image-${index}`} 
                            className="bg-gray-700 rounded-lg overflow-hidden hover:ring-2 hover:ring-purple-500 transition cursor-pointer"
                            onClick={() => setSelectedDesign({
                              id: `image-${Date.now()}-${index}`,
                              type: 'image',
                              prompt: imagePrompt,
                              imageUrl: imageUrl,
                              createdAt: new Date().toISOString(),
                            })}
                          >
                            <img 
                              src={imageUrl} 
                              alt={`Generated variation ${index + 1}`} // Changed from "Generated image" to just "Generated variation"
                              className="w-full h-48 object-cover"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = generatePlaceholderImage(`Image ${index + 1} (Error)`);
                              }}
                            />
                            <div className="p-4">
                              <h4 className="font-medium mb-2">Image Variation {index + 1}</h4>
                              <div className="flex justify-between">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCustomize({
                                      id: `image-${Date.now()}-${index}`,
                                      type: 'image',
                                      prompt: imagePrompt,
                                      imageUrl: imageUrl,
                                      createdAt: new Date().toISOString(),
                                    });
                                  }}
                                  className="px-3 py-1 bg-purple-600 hover:bg-purple-700 rounded text-sm transition"
                                >
                                  Customize
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSaveDesign({
                                      id: `image-${Date.now()}-${index}`,
                                      type: 'image',
                                      prompt: imagePrompt,
                                      imageUrl: imageUrl,
                                      createdAt: new Date().toISOString(),
                                    });
                                  }}
                                  className="px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded text-sm transition"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Original form - you can keep for other design types */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {designs.map((design) => (
                      <div 
                        key={design.id} 
                        className="bg-gray-700 rounded-lg overflow-hidden hover:ring-2 hover:ring-purple-500 transition cursor-pointer"
                        onClick={() => setSelectedDesign(design)}
                      >
                        <img 
                          src={design.imageUrl} 
                          alt={`Generated ${design.type}`}
                          className="w-full h-40 object-cover"
                        />
                        <div className="p-4">
                          <h4 className="font-medium mb-2 truncate">{design.type.charAt(0).toUpperCase() + design.type.slice(1)} Design</h4>
                          <p className="text-gray-400 text-sm mb-4 line-clamp-2">{design.prompt}</p>
                          
                          <div className="flex justify-between">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCustomize(design);
                              }}
                              className="px-3 py-1 bg-purple-600 hover:bg-purple-700 rounded text-sm transition"
                            >
                              Customize
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSaveDesign(design);
                              }}
                              className="px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded text-sm transition"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

           
            
          )}
               
            
         
          

       
          {/* Saved Designs Tab */}
          {activeTab === 'saved' && (
            <div>
              <div className="bg-gray-800 rounded-lg shadow-lg p-6">
                <h3 className="text-xl font-semibold mb-4">Your Saved Designs</h3>
                
                {loading ? (
                  <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
                    <p className="mt-2">Loading your designs...</p>
                  </div>
                ) : savedDesigns.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {savedDesigns.map((design) => (
                      <div 
                        key={design.id} 
                        className="bg-gray-700 rounded-lg overflow-hidden hover:ring-2 hover:ring-purple-500 transition cursor-pointer"
                        onClick={() => setSelectedDesign(design)}
                      >
                        <div className="h-48 overflow-hidden">
                          <img 
                            src={design.imageUrl} 
                            alt={design.prompt || 'Saved design'} 
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='400' viewBox='0 0 600 400'%3E%3Crect width='600' height='400' fill='%238B5CF6'/%3E%3Ctext x='50%25' y='50%25' font-family='Arial' font-size='24' fill='white' text-anchor='middle' dominant-baseline='middle'%3EImage not available%3C/text%3E%3C/svg%3E";
                            }}
                          />
                        </div>
                        <div className="p-4">
                          <h4 className="font-medium truncate">{design.prompt || 'Untitled Design'}</h4>
                          <p className="text-sm text-gray-400 mt-1">
                            {new Date(design.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-400">You don't have any saved designs yet.</p>
                    <button 
                      onClick={() => setActiveTab('create')}
                      className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-500"
                    >
                      Create Your First Design
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Templates Tab */}
          {activeTab === 'templates' && (
            <div>
              <div className="bg-gray-800 rounded-lg shadow-lg p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-semibold">Template Gallery</h3>
                  <div className="flex items-center space-x-2">
                    <select className="bg-gray-700 border border-gray-600 text-white rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
                      <option>All Categories</option>
                      <option>Banners</option>
                      <option>Logos</option>
                      <option>Posters</option>
                      <option>Social Media</option>
                    </select>
                    <select className="bg-gray-700 border border-gray-600 text-white rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
                      <option>Most Popular</option>
                      <option>Newest</option>
                      <option>Trending</option>
                    </select>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <div key={i} className="bg-gray-700 rounded-lg overflow-hidden group cursor-pointer">
                      <div className="relative">
                        <img 
                          src={`https://via.placeholder.com/300x200/8B5CF6/FFFFFF?text=Template+${i}`} 
                          alt={`Template ${i}`}
                          className="w-full h-40 object-cover group-hover:opacity-90 transition"
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                          <button className="px-3 py-2 bg-purple-600 text-white text-sm rounded-md font-medium">
                            Use Template
                          </button>
                        </div>
                      </div>
                      <div className="p-3">
                        <h4 className="font-medium text-sm">Template {i}</h4>
                        <p className="text-xs text-gray-400">Professional {i % 4 === 0 ? 'Banner' : i % 4 === 1 ? 'Logo' : i % 4 === 2 ? 'Poster' : 'Social Media'}</p>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="mt-6 flex justify-center">
                  <nav className="flex items-center">
                    <button className="px-3 py-1 bg-gray-700 rounded-l-md border-r border-gray-600">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </button>
                    <button className="px-3 py-1 bg-purple-600">1</button>
                    <button className="px-3 py-1 bg-gray-700">2</button>
                    <button className="px-3 py-1 bg-gray-700">3</button>
                    <button className="px-3 py-1 bg-gray-700 rounded-r-md border-l border-gray-600">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="col-span-2">
                  <div className="bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
                    <h3 className="text-xl font-semibold mb-4">Account Settings</h3>
                    
                    <div className="space-y-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={currentUser?.email || ''}
                          disabled
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-md text-white cursor-not-allowed"
                        />
                        <p className="mt-1 text-xs text-gray-400">Your email address is used for login</p>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Display Name
                        </label>
                        <input
                          type="text"
                          placeholder="Enter a display name"
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white"
                        />
                      </div>
                      
                      <div>
                        <button className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-md font-medium transition">
                          Update Profile
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-gray-800 rounded-lg shadow-lg p-6">
                    <h3 className="text-xl font-semibold mb-4">Password & Security</h3>
                    
                    <div className="space-y-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Current Password
                        </label>
                        <input
                          type="password"
                          placeholder="Enter your current password"
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          New Password
                        </label>
                        <input
                          type="password"
                          placeholder="Enter a new password"
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          placeholder="Confirm your new password"
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white"
                        />
                      </div>
                      
                      <div>
                        <button className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-md font-medium transition">
                          Change Password
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div>
                  <div className="bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
                    <h3 className="text-xl font-semibold mb-4">Subscription</h3>
                    
                    <div className="bg-purple-900 bg-opacity-40 border border-purple-500 rounded-lg p-4 mb-6">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">Free Plan</h4>
                        <span className="px-2 py-1 bg-purple-600 rounded text-xs font-medium">Active</span>
                      </div>
                      <p className="text-sm text-gray-300 mb-4">You are currently on the Free plan with limited features.</p>
                      <button className="w-full py-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-md font-medium hover:opacity-90 transition">
                        Upgrade to Pro
                      </button>
                    </div>
                    
                    <div className="border-t border-gray-700 pt-4">
                      <h4 className="font-medium mb-2">Pro Plan Features</h4>
                      <ul className="text-sm text-gray-300 space-y-2">
                        <li className="flex items-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          Unlimited designs
                        </li>
                        <li className="flex items-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          Advanced customization
                        </li>
                        <li className="flex items-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          Higher quality exports
                        </li>
                        <li className="flex items-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          Priority support
                        </li>
                        <li className="flex items-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          Brand style integration
                        </li>
                      </ul>
                    </div>
                  </div>
                  
                  <div className="bg-gray-800 rounded-lg shadow-lg p-6">
                    <h3 className="text-xl font-semibold mb-4">Usage Stats</h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between py-3 border-b border-gray-700">
                        <div>
                          <h5 className="font-medium">Monthly Designs</h5>
                          <p className="text-sm text-gray-400">0 / 15 designs used</p>
                        </div>
                        <div className="w-32 h-2 bg-gray-700 rounded-full overflow-hidden">
                          <div className="w-1/3 h-full bg-purple-500"></div>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between py-3 border-b border-gray-700">
                        <div>
                          <h5 className="font-medium">Storage Space</h5>
                          <p className="text-sm text-gray-400">0 MB / 100 MB used</p>
                        </div>
                        <div className="w-32 h-2 bg-gray-700 rounded-full overflow-hidden">
                          <div className="w-1/4 h-full bg-purple-500"></div>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between py-3">
                        <div>
                          <h5 className="font-medium">API Requests</h5>
                          <p className="text-sm text-gray-400">0 / 100 requests used</p>
                        </div>
                        <div className="w-32 h-2 bg-gray-700 rounded-full overflow-hidden">
                          <div className="w-1/5 h-full bg-purple-500"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-gray-800 rounded-lg shadow-lg p-6">
                    <h3 className="text-xl font-semibold mb-4">Notifications</h3>
                    
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h5 className="font-medium">Email Notifications</h5>
                          <p className="text-sm text-gray-400">Receive updates and newsletters</p>
                        </div>
                        <button className="w-12 h-6 bg-purple-600 rounded-full relative">
                          <span className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></span>
                        </button>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <h5 className="font-medium">Design Completion</h5>
                          <p className="text-sm text-gray-400">Get notified when designs are ready</p>
                        </div>
                        <button className="w-12 h-6 bg-gray-700 rounded-full relative">
                          <span className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full"></span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

  export default Dashboard;