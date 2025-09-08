// background.js - Tab Manager Pro
// Initialize storage on installation
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    savedSites: {}, // Store saved important sites
    tabHistory: [], // Store tab history for analytics
    settings: {
      autoSaveImportantSites: false,
      maxHistoryEntries: 1000
    }
  });

  console.log('Tab Manager Pro installed and initialized');
});

// Track tab creation for history
chrome.tabs.onCreated.addListener((tab) => {
  if (tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
    addToHistory(tab.url, tab.title || 'Untitled', 'created');
  }
});

// Track tab updates for history
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
    addToHistory(tab.url, tab.title || 'Untitled', 'visited');
  }
});

// Add entry to tab history
async function addToHistory(url, title, action) {
  try {
    const data = await chrome.storage.local.get(['tabHistory', 'settings']);
    const history = data.tabHistory || [];
    const settings = data.settings || {};
    
    const entry = {
      url: url,
      title: title,
      action: action,
      timestamp: Date.now(),
      domain: extractDomain(url)
    };
    
    // Add to beginning of array
    history.unshift(entry);
    
    // Limit history size
    const maxEntries = settings.maxHistoryEntries || 1000;
    if (history.length > maxEntries) {
      history.splice(maxEntries);
    }
    
    await chrome.storage.local.set({ tabHistory: history });
  } catch (error) {
    console.error('Error adding to history:', error);
  }
}

// Helper function to extract domain from URL
function extractDomain(url) {
  try {
    const urlObject = new URL(url);
    return urlObject.hostname.toLowerCase();
  } catch (e) {
    console.error('Invalid URL:', e);
    return null;
  }
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'getSavedSites':
      chrome.storage.local.get('savedSites', (data) => {
        sendResponse(data.savedSites || {});
      });
      return true;

    case 'saveSite':
      saveSite(request.url, request.title, request.favicon)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ 
          success: false, 
          error: error.message 
        }));
      return true;

    case 'removeSavedSite':
      removeSavedSite(request.url)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ 
          success: false, 
          error: error.message 
        }));
      return true;

    case 'getTabHistory':
      getTabHistory(request.limit || 100)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ 
          success: false, 
          error: error.message 
        }));
      return true;

    case 'clearHistory':
      clearTabHistory()
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ 
          success: false, 
          error: error.message 
        }));
      return true;

    case 'getStats':
      getTabStats()
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ 
          success: false, 
          error: error.message 
        }));
      return true;
  }
});

// Function to save a site
async function saveSite(url, title, favicon) {
  try {
    const data = await chrome.storage.local.get('savedSites');
    const savedSites = data.savedSites || {};

    savedSites[url] = {
      title: title,
      favicon: favicon,
      savedAt: Date.now()
    };

    await chrome.storage.local.set({ savedSites });
    return { success: true };
  } catch (error) {
    console.error('Error saving site:', error);
    return { success: false, error: error.message };
  }
}

// Function to remove a saved site
async function removeSavedSite(url) {
  try {
    const data = await chrome.storage.local.get('savedSites');
    const savedSites = data.savedSites || {};

    delete savedSites[url];

    await chrome.storage.local.set({ savedSites });
    return { success: true };
  } catch (error) {
    console.error('Error removing saved site:', error);
    return { success: false, error: error.message };
  }
}

// Function to get tab history
async function getTabHistory(limit = 100) {
  try {
    const data = await chrome.storage.local.get('tabHistory');
    const history = data.tabHistory || [];
    
    return { 
      success: true, 
      history: history.slice(0, limit) 
    };
  } catch (error) {
    console.error('Error getting tab history:', error);
    return { success: false, error: error.message };
  }
}

// Function to clear tab history
async function clearTabHistory() {
  try {
    await chrome.storage.local.set({ tabHistory: [] });
    return { success: true };
  } catch (error) {
    console.error('Error clearing tab history:', error);
    return { success: false, error: error.message };
  }
}

// Function to get tab statistics
async function getTabStats() {
  try {
    const data = await chrome.storage.local.get(['tabHistory', 'savedSites']);
    const history = data.tabHistory || [];
    const savedSites = data.savedSites || {};
    
    // Calculate domain frequency
    const domainCount = {};
    history.forEach(entry => {
      if (entry.domain) {
        domainCount[entry.domain] = (domainCount[entry.domain] || 0) + 1;
      }
    });
    
    // Get top domains
    const topDomains = Object.entries(domainCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([domain, count]) => ({ domain, count }));
    
    return {
      success: true,
      stats: {
        totalVisits: history.length,
        savedSites: Object.keys(savedSites).length,
        uniqueDomains: Object.keys(domainCount).length,
        topDomains: topDomains
      }
    };
  } catch (error) {
    console.error('Error getting tab stats:', error);
    return { success: false, error: error.message };
  }
}