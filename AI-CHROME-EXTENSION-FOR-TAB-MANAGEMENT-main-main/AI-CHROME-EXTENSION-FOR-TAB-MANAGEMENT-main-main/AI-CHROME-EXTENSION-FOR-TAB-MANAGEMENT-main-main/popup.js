// popup.js - Tab Manager
document.addEventListener('DOMContentLoaded', async () => {
  await loadTabManager();
  
  // Setup clear all saved sites button
  document.getElementById('clear-saved').addEventListener('click', clearAllSavedSites);
});

// Main function to load tab manager
async function loadTabManager() {
  try {
    // Get all open tabs
    const tabs = await chrome.tabs.query({});
    
    // Get saved sites from storage
    const savedSites = await getSavedSites();
    
    // Update stats
    updateStats(tabs.length, Object.keys(savedSites).length);
    
    // Display open tabs
    displayOpenTabs(tabs, savedSites);
    
    // Display saved sites
    displaySavedSites(savedSites);
    
  } catch (error) {
    console.error('Error loading tab manager:', error);
    showError('Failed to load tabs');
  }
}

// Update statistics display
function updateStats(openTabs, savedSites) {
  const statsDiv = document.getElementById('stats');
  statsDiv.innerHTML = `
    📊 <strong>${openTabs}</strong> open tabs | 
    ⭐ <strong>${savedSites}</strong> saved sites
  `;
}

// Display all open tabs
function displayOpenTabs(tabs, savedSites) {
  const container = document.getElementById('open-tabs');
  container.innerHTML = '';
  
  if (tabs.length === 0) {
    container.innerHTML = '<div class="empty-state">No open tabs found</div>';
    return;
  }
  
  tabs.forEach(tab => {
    const tabItem = createTabItem(tab, savedSites);
    container.appendChild(tabItem);
  });
}

// Create a tab item element
function createTabItem(tab, savedSites) {
  const tabDiv = document.createElement('div');
  tabDiv.className = 'tab-item';
  
  const isCurrentTab = tab.active;
  if (isCurrentTab) {
    tabDiv.style.border = '2px solid #007bff';
  }
  
  const isSaved = savedSites[tab.url];
  
  // Create favicon
  const favicon = document.createElement('img');
  favicon.className = 'tab-favicon';
  favicon.src = tab.favIconUrl || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" fill="%23ddd"/></svg>';
  favicon.onerror = function() {
    this.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" fill="%23ddd"/></svg>';
  };
  
  // Create tab info
  const tabInfo = document.createElement('div');
  tabInfo.className = 'tab-info';
  
  const tabTitle = document.createElement('div');
  tabTitle.className = 'tab-title';
  tabTitle.textContent = tab.title || 'Untitled';
  
  const tabUrl = document.createElement('div');
  tabUrl.className = 'tab-url';
  tabUrl.textContent = tab.url;
  
  tabInfo.appendChild(tabTitle);
  tabInfo.appendChild(tabUrl);
  
  // Create actions
  const tabActions = document.createElement('div');
  tabActions.className = 'tab-actions';
  
  const saveBtn = document.createElement('button');
  saveBtn.className = `save-btn ${isSaved ? 'saved' : ''}`;
  saveBtn.textContent = isSaved ? 'Saved' : 'Save';
  saveBtn.disabled = isSaved;
  
  // Add event listener for save button
  saveBtn.addEventListener('click', () => {
    toggleSaveSite(tab.url, tab.title, tab.favIconUrl || '', saveBtn);
  });
  
  const closeBtn = document.createElement('button');
  closeBtn.className = 'close-btn';
  closeBtn.textContent = '×';
  
  // Add event listener for close button
  closeBtn.addEventListener('click', () => {
    closeTab(tab.id);
  });
  
  tabActions.appendChild(saveBtn);
  tabActions.appendChild(closeBtn);
  
  // Assemble the tab item
  tabDiv.appendChild(favicon);
  tabDiv.appendChild(tabInfo);
  tabDiv.appendChild(tabActions);
  
  return tabDiv;
}

// Display saved sites
function displaySavedSites(savedSites) {
  const container = document.getElementById('saved-sites');
  container.innerHTML = '';
  
  const siteEntries = Object.entries(savedSites);
  
  if (siteEntries.length === 0) {
    container.innerHTML = '<div class="empty-state">No saved sites yet. Save important sites from the tabs above!</div>';
    return;
  }
  
  siteEntries.forEach(([url, siteData]) => {
    const siteItem = createSavedSiteItem(url, siteData);
    container.appendChild(siteItem);
  });
}

// Create a saved site item element
function createSavedSiteItem(url, siteData) {
  const siteDiv = document.createElement('div');
  siteDiv.className = 'saved-item';
  
  // Create favicon
  const favicon = document.createElement('img');
  favicon.className = 'tab-favicon';
  favicon.src = siteData.favicon || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" fill="%23ddd"/></svg>';
  favicon.onerror = function() {
    this.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" fill="%23ddd"/></svg>';
  };
  
  // Create site info
  const siteInfo = document.createElement('div');
  siteInfo.className = 'tab-info';
  
  const siteTitle = document.createElement('div');
  siteTitle.className = 'tab-title';
  siteTitle.textContent = siteData.title || 'Untitled';
  
  const siteUrl = document.createElement('div');
  siteUrl.className = 'tab-url';
  siteUrl.textContent = url;
  
  const savedDate = document.createElement('div');
  savedDate.style.fontSize = '11px';
  savedDate.style.color = '#888';
  savedDate.style.marginTop = '2px';
  savedDate.textContent = `Saved: ${new Date(siteData.savedAt).toLocaleDateString()}`;
  
  siteInfo.appendChild(siteTitle);
  siteInfo.appendChild(siteUrl);
  siteInfo.appendChild(savedDate);
  
  // Create actions
  const siteActions = document.createElement('div');
  siteActions.className = 'saved-actions';
  
  const openBtn = document.createElement('button');
  openBtn.className = 'open-btn';
  openBtn.textContent = 'Open';
  
  // Add event listener for open button
  openBtn.addEventListener('click', () => {
    openSavedSite(url);
  });
  
  const removeBtn = document.createElement('button');
  removeBtn.className = 'remove-btn';
  removeBtn.textContent = '×';
  
  // Add event listener for remove button
  removeBtn.addEventListener('click', () => {
    removeSavedSite(url);
  });
  
  siteActions.appendChild(openBtn);
  siteActions.appendChild(removeBtn);
  
  // Assemble the site item
  siteDiv.appendChild(favicon);
  siteDiv.appendChild(siteInfo);
  siteDiv.appendChild(siteActions);
  
  return siteDiv;
}

// Toggle save/unsave a site
async function toggleSaveSite(url, title, favicon, buttonElement) {
  try {
    console.log('Attempting to save site:', { url, title, favicon });
    
    const savedSites = await getSavedSites();
    console.log('Current saved sites:', savedSites);
    
    if (savedSites[url]) {
      // Already saved, don't do anything (button should be disabled)
      console.log('Site already saved');
      return;
    }
    
    // Save the site
    savedSites[url] = {
      title: title || 'Untitled',
      favicon: favicon || '',
      savedAt: Date.now()
    };
    
    console.log('Saving site data:', savedSites[url]);
    
    await chrome.storage.local.set({ savedSites: savedSites });
    console.log('Site saved successfully');
    
    // Update button
    buttonElement.textContent = 'Saved';
    buttonElement.className = 'save-btn saved';
    buttonElement.disabled = true;
    
    // Refresh saved sites display
    displaySavedSites(savedSites);
    
    // Update stats
    const tabs = await chrome.tabs.query({});
    updateStats(tabs.length, Object.keys(savedSites).length);
    
    // Show success message
    console.log('Site saved and UI updated');
    
  } catch (error) {
    console.error('Error saving site:', error);
    alert('Failed to save site: ' + error.message);
  }
}

// Open a saved site
async function openSavedSite(url) {
  try {
    await chrome.tabs.create({ url: url });
  } catch (error) {
    console.error('Error opening site:', error);
    alert('Failed to open site');
  }
}

// Remove a saved site
async function removeSavedSite(url) {
  try {
    const savedSites = await getSavedSites();
    delete savedSites[url];
    
    await chrome.storage.local.set({ savedSites: savedSites });
    
    // Refresh displays
    await loadTabManager();
    
  } catch (error) {
    console.error('Error removing saved site:', error);
    alert('Failed to remove saved site');
  }
}

// Close a tab
async function closeTab(tabId) {
  try {
    await chrome.tabs.remove(tabId);
    
    // Refresh the tab list
    setTimeout(loadTabManager, 100); // Small delay to ensure tab is closed
    
  } catch (error) {
    console.error('Error closing tab:', error);
    alert('Failed to close tab');
  }
}

// Clear all saved sites
async function clearAllSavedSites() {
  if (confirm('Are you sure you want to clear all saved sites? This action cannot be undone.')) {
    try {
      await chrome.storage.local.set({ savedSites: {} });
      await loadTabManager();
    } catch (error) {
      console.error('Error clearing saved sites:', error);
      alert('Failed to clear saved sites');
    }
  }
}

// Get saved sites from storage
async function getSavedSites() {
  try {
    const result = await chrome.storage.local.get('savedSites');
    return result.savedSites || {};
  } catch (error) {
    console.error('Error getting saved sites:', error);
    return {};
  }
}

// Utility function to escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Show error message
function showError(message) {
  const container = document.getElementById('open-tabs');
  container.innerHTML = `<div class="empty-state" style="color: #dc3545;">Error: ${message}</div>`;
}

// Functions are now attached via event listeners, no need for global assignments