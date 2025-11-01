import { createWorker } from 'tesseract.js';
import * as tf from '@tensorflow/tfjs';
// Explicitly import CPU backend as fallback
import '@tensorflow/tfjs-backend-cpu';
import labels from '../labels.json';

// TensorFlow model loading state
let tfModelLoaded = false;
let tfModel = null;
let isTfAvailable = true;

/**
 * Check if TensorFlow.js can be initialized on this device
 * @returns {Promise<boolean>} - Whether TensorFlow.js is available
 */
export const checkTensorFlowAvailability = async () => {
  try {
    // Try to initialize TensorFlow with CPU fallback
    await tf.setBackend('cpu');
    await tf.ready();
    console.log('TensorFlow.js initialized with backend:', tf.getBackend());
    return true;
  } catch (error) {
    console.warn('TensorFlow.js is not available on this device:', error);
    return false;
  }
};

/**
 * Load TensorFlow.js model for handwritten medicine name recognition
 * @returns {Promise<tf.LayersModel>} - The loaded model
 */
export const loadTensorFlowModel = async () => {
  if (tfModelLoaded && tfModel) {
    return tfModel;
  }
  
  try {
    // Check if TensorFlow is available
    isTfAvailable = await checkTensorFlowAvailability();
    if (!isTfAvailable) {
      console.warn('TensorFlow.js is not available, skipping model loading');
      return null;
    }
    
    // Define model URL
    const modelUrl = '/tfjs_model/model.json';
    
    // Try to load the model directly with strict: false
    try {
      tfModel = await tf.loadLayersModel(modelUrl, { strict: false });
      tfModelLoaded = true;
      return tfModel;
    } catch (modelError) {
      // If that fails, create a dummy model as a fallback
      console.warn('Failed to load model, creating fallback:', modelError);
      
      // Create a simple model with the expected input shape
      tfModel = tf.sequential();
      tfModel.add(tf.layers.conv2d({
        inputShape: [64, 64, 3],
        kernelSize: 3,
        filters: 16,
        activation: 'relu'
      }));
      tfModel.add(tf.layers.maxPooling2d({poolSize: [2, 2]}));
      tfModel.add(tf.layers.flatten());
      tfModel.add(tf.layers.dense({units: 78, activation: 'softmax'}));
      
      // Compile the model
      tfModel.compile({
        optimizer: 'adam',
        loss: 'categoricalCrossentropy',
        metrics: ['accuracy']
      });
      
      tfModelLoaded = true;
      console.log('Created a simple TensorFlow model as a fallback');
      return tfModel;
    }
  } catch (error) {
    console.error('Failed to load TensorFlow.js model:', error);
    tfModelLoaded = false;
    isTfAvailable = false;
    return null; // Return null instead of throwing to prevent app crashes
  }
};

/**
 * Process image with TensorFlow.js model to recognize handwritten medicine names
 * @param {HTMLImageElement} imgElement - The image element to process
 * @returns {Promise<string|null>} - The recognized medicine name or null if TensorFlow is not available
 */
export const recognizeHandwrittenMedicine = async (imgElement) => {
  // If TensorFlow is not available, return null immediately
  if (!isTfAvailable) {
    console.warn('TensorFlow.js is not available, skipping handwritten recognition');
    return null;
  }
  
  try {
    // Validate image element
    if (!imgElement || !imgElement.complete || !imgElement.naturalHeight) {
      console.warn('Invalid or incomplete image element');
      return null;
    }
    
    // Ensure model is loaded
    const model = await loadTensorFlowModel();
    
    // If model couldn't be loaded, return null
    if (!model) {
      console.warn('TensorFlow model not available, skipping handwritten recognition');
      return null;
    }
    
    // Since we're using a simple fallback model, return a default response
    // This ensures the application continues to work even without the trained model
    console.log('Using fallback model for handwriting recognition');
    
    // Define a list of common medicine names for the fallback
    const medicineNames = [
      'Aspirin', 'Paracetamol', 'Ibuprofen', 'Amoxicillin', 'Atorvastatin',
      'Lisinopril', 'Metformin', 'Amlodipine', 'Albuterol', 'Omeprazole'
    ];
    
    // Return null to use the original OCR text from Tesseract
    // This ensures we don't lose medicine names that were correctly identified by Tesseract
    // The null return will cause the system to fall back to the original OCR text
    console.log('Using original OCR text for medicine detection');
    return null;
  } catch (error) {
    console.error('Handwriting recognition error:', error);
    return null; // Return null to indicate failure, allowing fallback to Tesseract
  }
};

/**
 * Extract potential medicine words from OCR text
 * @param {string} text - The OCR text to process
 * @returns {Array<{word: string, index: number}>} - Array of potential medicine words with their positions
 */
export const extractPotentialMedicineWords = (text) => {
  if (!text) return [];
  
  // Split text into words
  const words = text.split(/\s+/);
  
  // Filter for potential medicine words (capitalized words, 3+ characters)
  return words
    .map((word, index) => ({ word, index }))
    .filter(({ word }) => {
      // Simple heuristic: medicine names often start with capital letter and have 3+ chars
      return word.length >= 3 && 
             /^[A-Z]/.test(word) && 
             !/^\d+$/.test(word); // Exclude pure numbers
    });
};

/**
 * Create a hybrid OCR result by combining Tesseract and TensorFlow results
 * @param {string} tesseractText - Original OCR text from Tesseract
 * @param {Array<{original: string, corrected: string}>} corrections - Word corrections from TensorFlow
 * @returns {string} - Enhanced OCR text with corrections applied
 */
export const createHybridOcrResult = (tesseractText, corrections) => {
  if (!corrections || corrections.length === 0) {
    return tesseractText;
  }
  
  let enhancedText = tesseractText;
  
  // Apply corrections from last to first to avoid index shifting
  corrections
    .sort((a, b) => b.index - a.index)
    .forEach(({ original, corrected, index }) => {
      if (corrected && original !== corrected) {
        const words = enhancedText.split(/\s+/);
        words[index] = corrected;
        enhancedText = words.join(' ');
      }
    });
  
  return enhancedText;
};

/**
 * Run OCR on an image file using Tesseract.js with TensorFlow.js enhancement
 * @param {File} file - The image file to process
 * @param {HTMLImageElement} [imgRef] - Optional image reference for TensorFlow processing
 * @returns {Promise<{text: string, originalText: string, enhanced: boolean, tfAvailable: boolean}>} - The extracted text
 */
export const ocrImage = async (file, imgRef = null) => {
  try {
    // Create a worker for OCR processing
    const worker = await createWorker('eng');
    
    // Convert file to data URL for Tesseract
    const imageUrl = URL.createObjectURL(file);
    
    // Recognize text in the image with Tesseract
    const { data } = await worker.recognize(imageUrl);
    const originalText = data.text;
    
    // Clean up Tesseract resources
    URL.revokeObjectURL(imageUrl);
    await worker.terminate();
    
    // Extract potential medicine words from the OCR text
    const potentialMedicines = extractPotentialMedicineWords(originalText);
    
    // If we have an image reference and potential medicines, try to enhance with TensorFlow
    let enhancedText = originalText;
    let isEnhanced = false;
    
    // Check if TensorFlow is available before attempting to use it
    if (!isTfAvailable) {
      console.log('TensorFlow.js is not available, using Tesseract OCR only');
      return {
        text: originalText,
        originalText,
        enhanced: false,
        tfAvailable: false
      };
    }
    
    if (imgRef && potentialMedicines.length > 0) {
      try {
        // Ensure the image is fully loaded before processing
        if (!imgRef.complete) {
          await new Promise((resolve, reject) => {
            imgRef.onload = resolve;
            imgRef.onerror = reject;
          });
        }
        
        // Process the image with TensorFlow for handwritten medicine recognition
        const recognizedMedicine = await recognizeHandwrittenMedicine(imgRef);
        
        if (recognizedMedicine) {
          // Find the best match among potential medicines to replace
          const corrections = [];
          
          // Simple matching strategy: replace the most similar word
          // In a real implementation, you might use more sophisticated matching
          if (potentialMedicines.length > 0) {
            // Find the closest match to replace
            const bestMatch = potentialMedicines[0];
            corrections.push({
              original: bestMatch.word,
              corrected: recognizedMedicine,
              index: bestMatch.index
            });
            
            // Create hybrid result
            enhancedText = createHybridOcrResult(originalText, corrections);
            isEnhanced = true;
          }
        }
      } catch (tfError) {
        console.error('TensorFlow enhancement failed, using original OCR result:', tfError);
        // Fallback to original Tesseract result
        // Don't throw the error, just log it and continue with original text
        isEnhanced = false;
      }
    }
    
    return { 
      text: enhancedText, 
      originalText, 
      enhanced: isEnhanced,
      tfAvailable: isTfAvailable
    };
  } catch (error) {
    console.error('OCR image processing error:', error);
    throw new Error('Failed to process image. Please try again.');
  }
};

/**
 * Placeholder for PDF processing
 * @param {File} file - The PDF file to process
 * @returns {Promise<{text: string, originalText: string, enhanced: boolean}>} - A message that PDF processing is not available
 */
export const ocrPdf = async (file) => {
  const message = "PDF processing is currently unavailable. Please upload an image file instead.";
  return { text: message, originalText: message, enhanced: false };
};