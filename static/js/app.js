// Application Logic: BigQuery Release Notes Hub & Social Compiler

document.addEventListener('DOMContentLoaded', () => {
  // --- State Variables ---
  let allEntries = [];
  const selectedUpdates = new Map(); // Key: update_id, Value: update details object
  let initialComposerTemplate = ''; // Holds the initial text for reset function

  // --- DOM Elements ---
  const refreshBtn = document.getElementById('refresh-btn');
  const searchInput = document.getElementById('search-input');
  const clearSearchBtn = document.getElementById('clear-search-btn');
  const sortRadios = document.getElementsByName('sort-order');
  
  // Categories Checklist
  const catCheckboxes = {
    Feature: document.getElementById('cat-feature'),
    Change: document.getElementById('cat-change'),
    Announcement: document.getElementById('cat-announcement'),
    Issue: document.getElementById('cat-issue'),
    Breaking: document.getElementById('cat-breaking'),
    General: document.getElementById('cat-general'),
  };
  const selectAllCatsBtn = document.getElementById('select-all-cats');
  const deselectAllCatsBtn = document.getElementById('deselect-all-cats');

  // Containers & Overlays
  const notesFeed = document.getElementById('notes-feed');
  const loadingSkeleton = document.getElementById('loading-skeleton');
  const emptyState = document.getElementById('empty-state');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  const errorBanner = document.getElementById('error-banner');
  const errorMsgText = errorBanner.querySelector('.error-message');
  const closeErrorBtn = document.getElementById('close-error-btn');

  // Counters
  const totalVisibleCount = document.getElementById('total-visible-count');
  const totalSelectedCount = document.getElementById('total-selected-count');

  // Floating Bar
  const floatingBar = document.getElementById('floating-bar');
  const selectedBadgeCount = document.getElementById('selected-badge-count');
  const clearSelectionBtn = document.getElementById('clear-selection-btn');
  const tweetSelectedBtn = document.getElementById('tweet-selected-btn');

  // Tweet Composer Modal
  const composerModal = document.getElementById('composer-modal');
  const modalTitle = document.getElementById('modal-title');
  const composerTextarea = document.getElementById('composer-textarea');
  const charCounter = document.getElementById('char-counter');
  const resetComposerBtn = document.getElementById('reset-composer-btn');
  const tweetPreviewText = document.getElementById('tweet-preview-text');
  const copyTweetBtn = document.getElementById('copy-tweet-btn');
  const publishTweetBtn = document.getElementById('publish-tweet-btn');
  const closeModalBtn = document.getElementById('close-modal-btn');

  // --- Initial Setup & Event Listeners ---
  fetchReleaseNotes();

  refreshBtn.addEventListener('click', fetchReleaseNotes);
  
  // Filtering triggers
  searchInput.addEventListener('input', () => {
    toggleClearSearchBtn();
    filterAndRender();
  });
  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    toggleClearSearchBtn();
    filterAndRender();
    searchInput.focus();
  });
  
  Object.values(catCheckboxes).forEach(chk => {
    chk.addEventListener('change', filterAndRender);
  });
  
  selectAllCatsBtn.addEventListener('click', () => {
    setAllCheckboxes(true);
  });
  deselectAllCatsBtn.addEventListener('click', () => {
    setAllCheckboxes(false);
  });
  
  sortRadios.forEach(radio => {
    radio.addEventListener('change', filterAndRender);
  });

  resetFiltersBtn.addEventListener('click', resetAllFilters);
  closeErrorBtn.addEventListener('click', hideError);

  // Selection Floating Bar Actions
  clearSelectionBtn.addEventListener('click', clearAllSelections);
  tweetSelectedBtn.addEventListener('click', openComposerForSelected);

  // Modal Actions
  closeModalBtn.addEventListener('click', closeComposerModal);
  composerTextarea.addEventListener('input', handleComposerInput);
  resetComposerBtn.addEventListener('click', resetComposerTemplate);
  copyTweetBtn.addEventListener('click', copyTweetToClipboard);
  publishTweetBtn.addEventListener('click', publishTweetToTwitter);

  // Close modal when clicking outside content area
  composerModal.addEventListener('click', (e) => {
    if (e.target === composerModal) {
      closeComposerModal();
    }
  });

  // ESC key to close modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && composerModal.style.display === 'flex') {
      closeComposerModal();
    }
  });

  // --- Fetching API ---
  function fetchReleaseNotes() {
    showLoading();
    hideError();
    
    fetch('/api/notes')
      .then(res => {
        if (!res.ok) {
          throw new Error(`Server returned status ${res.status}`);
        }
        return res.json();
      })
      .then(data => {
        if (data.error) {
          throw new Error(data.error);
        }
        allEntries = data.entries || [];
        filterAndRender();
      })
      .catch(err => {
        console.error('Fetch error:', err);
        showError(`Failed to load release notes: ${err.message}`);
      })
      .finally(() => {
        hideLoading();
      });
  }

  // --- Filter and Render Logic ---
  function filterAndRender() {
    const query = searchInput.value.toLowerCase().trim();
    
    // Get list of active categories
    const activeCats = Object.entries(catCheckboxes)
      .filter(([_, checkbox]) => checkbox.checked)
      .map(([catName, _]) => catName);

    // Get sorting order
    let sortOrder = 'desc';
    sortRadios.forEach(radio => {
      if (radio.checked) sortOrder = radio.value;
    });

    let filteredCount = 0;
    const processedEntries = [];

    // Filter entries
    allEntries.forEach(entry => {
      // Filter updates inside the entry
      const matchingUpdates = entry.updates.filter(update => {
        // Category check
        const categoryMatch = activeCats.includes(update.category);
        if (!categoryMatch) return false;

        // Keyword search check
        if (query) {
          const searchIn = (update.category + ' ' + update.text_content).toLowerCase();
          return searchIn.includes(query);
        }
        
        return true;
      });

      if (matchingUpdates.length > 0) {
        processedEntries.push({
          ...entry,
          updates: matchingUpdates
        });
        filteredCount += matchingUpdates.length;
      }
    });

    // Sort entries by date (using entry indices or dates)
    // The raw feed is in descending order (newest first).
    if (sortOrder === 'asc') {
      processedEntries.reverse();
    }

    // Render results
    renderFeed(processedEntries);
    updateStats(filteredCount);
  }

  function renderFeed(entries) {
    notesFeed.innerHTML = '';
    
    if (entries.length === 0) {
      emptyState.style.display = 'flex';
      return;
    }
    
    emptyState.style.display = 'none';

    entries.forEach(entry => {
      const groupDiv = document.createElement('div');
      groupDiv.className = 'date-group';
      
      // Date Group Header
      const headerWrapper = document.createElement('div');
      headerWrapper.className = 'date-header-wrapper';
      
      const dateHeader = document.createElement('h3');
      dateHeader.className = 'date-header';
      dateHeader.textContent = entry.date;
      
      const line = document.createElement('div');
      line.className = 'date-line';
      
      headerWrapper.appendChild(dateHeader);
      headerWrapper.appendChild(line);
      groupDiv.appendChild(headerWrapper);

      // Render individual update cards inside this date group
      entry.updates.forEach(update => {
        const isSelected = selectedUpdates.has(update.id);
        const card = document.createElement('article');
        card.className = `update-card cat-stripe-${update.category} ${isSelected ? 'selected' : ''}`;
        card.dataset.id = update.id;
        
        // Header
        const cardHeader = document.createElement('div');
        cardHeader.className = 'update-card-header';
        
        const leftSide = document.createElement('div');
        leftSide.className = 'card-header-left';
        
        // Custom Checkbox
        const checkboxWrapper = document.createElement('div');
        checkboxWrapper.className = 'select-checkbox-wrapper';
        checkboxWrapper.title = 'Select this update to tweet';
        const checkbox = document.createElement('div');
        checkbox.className = 'select-checkbox';
        checkboxWrapper.appendChild(checkbox);
        
        // Badge
        const badge = document.createElement('span');
        badge.className = `badge badge-${update.category.toLowerCase()}`;
        badge.textContent = update.category;
        
        leftSide.appendChild(checkboxWrapper);
        leftSide.appendChild(badge);
        
        // Actions (Tweet Button)
        const actions = document.createElement('div');
        actions.className = 'card-actions';
        
        const tweetBtn = document.createElement('button');
        tweetBtn.className = 'btn-icon-only btn-tweet-action';
        tweetBtn.title = 'Create a Tweet for this update';
        tweetBtn.innerHTML = `
          <svg viewBox="0 0 24 24" width="16" height="16">
            <path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
          </svg>
        `;
        
        actions.appendChild(tweetBtn);
        
        cardHeader.appendChild(leftSide);
        cardHeader.appendChild(actions);
        
        // Body (HTML content)
        const cardBody = document.createElement('div');
        cardBody.className = 'update-card-body';
        cardBody.innerHTML = update.html_content;
        
        // Assemble Card
        card.appendChild(cardHeader);
        card.appendChild(cardBody);
        
        // --- Attach Event Listeners to Card ---
        // Toggle selection on clicking anywhere on card, except on links or action buttons
        card.addEventListener('click', (e) => {
          if (e.target.closest('a') || e.target.closest('.btn-tweet-action') || e.target.closest('button')) {
            return;
          }
          toggleSelection(update, card);
        });

        // Individual Tweet Action
        tweetBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          openComposerForSingle(update);
        });
        
        groupDiv.appendChild(card);
      });

      notesFeed.appendChild(groupDiv);
    });
  }

  // --- Selection Actions ---
  function toggleSelection(update, cardElement) {
    if (selectedUpdates.has(update.id)) {
      selectedUpdates.delete(update.id);
      cardElement.classList.remove('selected');
    } else {
      selectedUpdates.set(update.id, update);
      cardElement.classList.add('selected');
    }
    
    updateFloatingBar();
    updateStats(null); // Keep visible count, update selected count
  }

  function clearAllSelections() {
    selectedUpdates.clear();
    // Un-highlight all cards
    document.querySelectorAll('.update-card.selected').forEach(card => {
      card.classList.remove('selected');
    });
    updateFloatingBar();
    updateStats(null);
  }

  function updateFloatingBar() {
    const count = selectedUpdates.size;
    if (count > 0) {
      selectedBadgeCount.textContent = count;
      floatingBar.classList.add('active');
    } else {
      floatingBar.classList.remove('active');
    }
  }

  function updateStats(visibleCount) {
    if (visibleCount !== null) {
      totalVisibleCount.textContent = visibleCount;
    }
    totalSelectedCount.textContent = selectedUpdates.size;
  }

  // --- Filter Controls Helpers ---
  function setAllCheckboxes(checked) {
    Object.values(catCheckboxes).forEach(chk => {
      chk.checked = checked;
    });
    filterAndRender();
  }

  function toggleClearSearchBtn() {
    if (searchInput.value.length > 0) {
      clearSearchBtn.style.display = 'block';
    } else {
      clearSearchBtn.style.display = 'none';
    }
  }

  function resetAllFilters() {
    searchInput.value = '';
    toggleClearSearchBtn();
    setAllCheckboxes(true);
    // Sort radio
    sortRadios.forEach(radio => {
      if (radio.value === 'desc') radio.checked = true;
    });
    filterAndRender();
  }

  // --- Show/Hide UI States ---
  function showLoading() {
    loadingSkeleton.style.display = 'flex';
    notesFeed.innerHTML = '';
    emptyState.style.display = 'none';
    refreshBtn.disabled = true;
    refreshBtn.querySelector('.spinner-icon').classList.add('spinning');
  }

  function hideLoading() {
    loadingSkeleton.style.display = 'none';
    refreshBtn.disabled = false;
    refreshBtn.querySelector('.spinner-icon').classList.remove('spinning');
  }

  function showError(msg) {
    errorMsgText.textContent = msg;
    errorBanner.style.display = 'flex';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function hideError() {
    errorBanner.style.display = 'none';
  }

  // --- Tweet Template Logic ---
  
  /**
   * Helper to format a single update tweet text matching character limits
   */
  function generateSingleTweetText(update) {
    const category = update.category;
    const date = update.date;
    const text = update.text_content;
    const link = update.link;
    
    // Layout: "BigQuery Update [Date] - [Category]: [Text] [Link] #BigQuery #GoogleCloud"
    const header = `BigQuery Update (${date}) - ${category}: `;
    const footer = `\n\nRead more: ${link}\n#BigQuery #GoogleCloud`;
    
    const availableLength = 280 - header.length - footer.length;
    let textPart = text;
    if (text.length > availableLength) {
      textPart = text.substring(0, availableLength - 3) + "...";
    }
    
    return header + textPart + footer;
  }

  /**
   * Helper to format multiple updates tweet text matching character limits
   */
  function generateMultipleTweetText(updatesList) {
    const generalLink = "https://docs.cloud.google.com/bigquery/docs/release-notes";
    const header = `BigQuery Updates Overview 🚀\n`;
    const footer = `\nRead details: ${generalLink}\n#BigQuery #GoogleCloud`;
    
    const count = updatesList.length;
    const availableLength = 280 - header.length - footer.length;
    
    // Divide character budget equally among updates
    const itemLengthLimit = Math.floor(availableLength / count) - 10;
    
    let body = "";
    updatesList.forEach((update, idx) => {
      let text = update.text_content;
      // category label inside list
      const prefix = `• [${update.category}] `;
      const limit = itemLengthLimit - prefix.length;
      
      if (text.length > limit) {
        text = text.substring(0, limit - 3) + "...";
      }
      
      body += `${prefix}${text}\n`;
    });
    
    return header + body.trim() + footer;
  }

  // --- Modal Openers ---
  function openComposerForSingle(update) {
    modalTitle.textContent = 'Tweet Composer - Single Update';
    initialComposerTemplate = generateSingleTweetText(update);
    openComposerModal(initialComposerTemplate);
  }

  function openComposerForSelected() {
    if (selectedUpdates.size === 0) return;
    
    modalTitle.textContent = `Tweet Composer - Selected Updates (${selectedUpdates.size})`;
    const list = Array.from(selectedUpdates.values());
    
    if (list.length === 1) {
      initialComposerTemplate = generateSingleTweetText(list[0]);
    } else {
      initialComposerTemplate = generateMultipleTweetText(list);
    }
    
    openComposerModal(initialComposerTemplate);
  }

  function openComposerModal(text) {
    composerTextarea.value = text;
    updateComposerStats();
    composerModal.classList.add('active');
    composerModal.style.display = 'flex';
    composerTextarea.focus();
  }

  function closeComposerModal() {
    composerModal.classList.remove('active');
    setTimeout(() => {
      composerModal.style.display = 'none';
    }, 200);
  }

  // --- Composer Interactions ---
  function handleComposerInput() {
    updateComposerStats();
  }

  function updateComposerStats() {
    const text = composerTextarea.value;
    const len = text.length;
    
    charCounter.textContent = `${len} / 280`;
    tweetPreviewText.textContent = text || "[Your tweet preview will appear here]";
    
    // Color coding counter
    charCounter.className = 'char-counter';
    if (len >= 250 && len <= 280) {
      charCounter.classList.add('warning');
    } else if (len > 280) {
      charCounter.classList.add('danger');
    }
  }

  function resetComposerTemplate() {
    composerTextarea.value = initialComposerTemplate;
    updateComposerStats();
    composerTextarea.focus();
  }

  // --- Social Actions (Copy & Tweet) ---
  function copyTweetToClipboard() {
    const text = composerTextarea.value;
    if (!text) return;

    navigator.clipboard.writeText(text)
      .then(() => {
        showToast('Copied to clipboard!');
      })
      .catch(err => {
        console.error('Copy failed:', err);
        // Fallback for older browsers
        composerTextarea.select();
        try {
          document.execCommand('copy');
          showToast('Copied to clipboard!');
        } catch (e) {
          showError('Could not copy automatically. Please copy manually.');
        }
      });
  }

  function publishTweetToTwitter() {
    const text = composerTextarea.value;
    if (!text) return;
    
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // --- Visual Feedback Toast ---
  function showToast(message) {
    // Check if toast already exists
    let toast = document.querySelector('.toast-msg');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast-msg';
      document.body.appendChild(toast);
    }
    
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  }
});
