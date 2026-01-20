// ==UserScript==
// @name         Audionews.org Releases Downloader
// @namespace    https://audionews.org
// @version      4.0.0
// @description  Download multiple torrents with one click from Audionews.org. Features: batch download, pause/resume, cancel, custom date ranges, progress tracking.
// @author       Marco Trevisani <marco.trevisani81@gmail.com>
// @match        https://audionews.org/tracker.php*
// @grant        GM_addStyle
// ==/UserScript==

(function() {

    'use strict';

    // ----- CONFIGURATION AND STYLE -----

    const downloadDelay = 500; // Delay in ms between each automatic download
    const seedClass = 'seedmed'; // CSS class for already seeded torrents
    const leechClass = 'leechmed'; // CSS class for already leeched torrents
    const STORAGE_KEY = 'an_downloader_state'; // localStorage key for pause/resume persistence

    // Inject persistent row highlight (fuchsia) and UI styles using rem units
    GM_addStyle(`
        :root {
            --an-progress-bg: #e1e1e1;
            --an-border-color: #bbb;
            --an-bar-radius: 0.25rem;
            --an-bar-height: 1.375rem;
            --an-bar-fill: #4CAF50;
            --an-bar-warning: #FFA500;
            --an-bar-error: #f44336;
            --an-text-label: #0061FF;
            --an-text-main: #222;
            --an-text-muted: #666;
            --an-row-fuchsia: #f400A1;
        }
        .spacer_6 { display: grid; margin-bottom: 5rem !important; }
        #buttons-container { width: auto; height: 1.625rem; line-height: 1.625rem; float: right; margin-top: 0.5rem; }
        #buttons-label { float: left; font-size: 0.8125rem; margin-right: 0.625rem; font-weight: bold; }
        .button-download { float: left; font-size: 0.75rem; margin-right: 0.75rem; cursor: pointer; padding: 0.125rem 0.5rem; border-radius: 0.25rem; }
        .button-download:hover { background-color: #f0f0f0; }
        .button-download:focus { outline: 2px solid var(--an-text-label); outline-offset: 2px; }
        .current-month { color: var(--an-text-label); font-weight: bold; }
        #control-buttons { float: left; margin-left: 0.5rem; display: none; }
        #control-buttons button {
            font-size: 0.75rem;
            padding: 0.125rem 0.5rem;
            border-radius: 0.25rem;
            cursor: pointer;
            margin-right: 0.25rem;
        }
        #control-buttons button:focus { outline: 2px solid var(--an-text-label); outline-offset: 2px; }
        .btn-cancel { background-color: #f44336; color: white; border: none; }
        .btn-cancel:hover { background-color: #d32f2f; }
        .btn-pause { background-color: #FFA500; color: white; border: none; }
        .btn-pause:hover { background-color: #ff8f00; }
        .btn-resume { background-color: #4CAF50; color: white; border: none; }
        .btn-resume:hover { background-color: #388e3c; }
        .downloaded-row-fuchsia > td > a {
            color: var(--an-row-fuchsia) !important;
            transition: color 0.3s;
        }
        #progress-container {
            display: block;
            width: 100%;
            background: none !important;
            box-sizing: border-box;
            border: none !important;
            border-radius: 0;
            margin: 0 0 0.125rem 0 !important;
            padding: 0 !important;
            position: relative;
        }
        #progress-bar-outer {
            width: 100%;
            height: var(--an-bar-height);
            background: var(--an-progress-bg);
            border: 1px solid var(--an-border-color);
            border-radius: var(--an-bar-radius);
            position: relative;
            overflow: hidden;
        }
        #progress-bar-fill {
            height: 100%;
            background-color: var(--an-bar-fill);
            border-radius: var(--an-bar-radius) 0 0 var(--an-bar-radius);
            width: 0%;
            transition: width 0.3s;
            position: absolute;
            left: 0;
            top: 0;
        }
        #progress-bar-fill.no-torrents { background-color: var(--an-bar-warning); }
        #progress-bar-fill.error { background-color: var(--an-bar-error); }
        #progress-text {
            position: absolute;
            width: 100%;
            height: var(--an-bar-height);
            left: 0;
            top: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            text-align: center;
            font-weight: bold;
            color: var(--an-text-main);
            font-size: 0.875rem;
            z-index: 2;
            pointer-events: none;
            background: transparent !important;
            user-select: none;
        }
        #progress-status {
            font-size: 0.6875rem;
            text-align: left;
            color: var(--an-text-muted);
            font-weight: bold;
            margin-top: 0.625rem;
            margin-bottom: 0;
            position: relative;
        }
        #error-message {
            display: none;
            font-size: 0.75rem;
            color: var(--an-bar-error);
            background-color: #ffebee;
            padding: 0.5rem;
            border-radius: 0.25rem;
            margin-top: 0.25rem;
            border: 1px solid #ffcdd2;
        }
        #date-range-selector {
            display: none;
            margin-top: 0.5rem;
            padding: 0.75rem;
            background-color: #f5f5f5;
            border-radius: 0.25rem;
            border: 1px solid var(--an-border-color);
        }
        #date-range-selector label { margin-right: 0.5rem; font-size: 0.8125rem; font-weight: bold; }
        #date-range-selector input {
            padding: 0.25rem;
            border: 1px solid var(--an-border-color);
            border-radius: 0.25rem;
            font-size: 0.8125rem;
        }
        #date-range-selector input:focus { outline: 2px solid var(--an-text-label); outline-offset: 1px; }
        #date-range-selector button {
            margin-left: 0.5rem;
            padding: 0.25rem 0.75rem;
            background-color: var(--an-text-label);
            color: white;
            border: none;
            border-radius: 0.25rem;
            cursor: pointer;
            font-size: 0.8125rem;
        }
        #date-range-selector button:hover { background-color: #004ecb; }
        #date-range-selector button:focus { outline: 2px solid var(--an-text-label); outline-offset: 2px; }
    `);

    // ----- STATE MANAGEMENT -----

    let downloadState = {
        currentIndex: 0,
        totalTorrents: 0,
        isCancelled: false,
        isPaused: false,
        isDownloading: false,
        downloadTimeout: null,
        downloadLinks: [],
        currentMode: 'monthly',
        currentFilter: null,
        startDate: null,
        endDate: null
    };

    function saveStateToStorage() {
        try {
            const stateToSave = {
                currentIndex: downloadState.currentIndex,
                totalTorrents: downloadState.totalTorrents,
                isPaused: downloadState.isPaused,
                currentMode: downloadState.currentMode,
                currentFilter: downloadState.currentFilter,
                startDate: downloadState.startDate,
                endDate: downloadState.endDate,
                downloadLinks: Array.from(document.querySelectorAll('.download-now')).map(link => ({
                    href: link.href,
                    torrentName: link.closest('tr')?.querySelector('a')?.textContent || 'Unknown'
                }))
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
        } catch (e) {
            console.warn('Failed to save state to localStorage:', e);
        }
    }

    function loadStateFromStorage() {
        try {
            const savedState = localStorage.getItem(STORAGE_KEY);
            if (savedState) {
                const parsed = JSON.parse(savedState);
                if (parsed.isPaused && parsed.downloadLinks && parsed.downloadLinks.length > 0) {
                    return parsed;
                }
            }
        } catch (e) {
            console.warn('Failed to load state from localStorage:', e);
        }
        return null;
    }

    function clearStateFromStorage() {
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch (e) {
            console.warn('Failed to clear state from localStorage:', e);
        }
    }

    function resetState() {
        downloadState = {
            currentIndex: 0,
            totalTorrents: 0,
            isCancelled: false,
            isPaused: false,
            isDownloading: false,
            downloadTimeout: null,
            downloadLinks: [],
            currentMode: 'monthly',
            currentFilter: null,
            startDate: null,
            endDate: null
        };
        if (!downloadState.isPaused) {
            clearStateFromStorage();
        }
    }

    // ----- UTILITY FUNCTIONS -----

    /**
     * Returns the current month as a number (1-12).
     */
    const getCurrentMonth = () => new Date().getMonth() + 1;

    /**
     * Returns the month name given a numeric month (1-12).
     * @param {number} month
     */
    const getMonthName = (month) =>
        new Date(new Date().setMonth(month - 1)).toLocaleString("en-us", { month: "long" });

    /**
     * Returns a two-digit-month string.
     * @param {number} month
     */
    const getMonthFormatted = (month) => ("0" + month).slice(-2);

    /**
     * Extracts month as string ("01"..."12") from release date text.
     * Handles date format: "[MM..." or "MM..."
     * @param {string} releaseDate
     */
    const getMonthFromReleaseDate = (releaseDate) =>
        releaseDate.charAt(0) === '[' ? releaseDate.substring(1, 3) : releaseDate.substring(0, 2);

    /**
     * Parses various date formats and returns a Date object.
     * Handles formats: "[DD.MM.YY]", "[DD.MM.YYYY]", "DD.MM.YY", "DD.MM.YYYY"
     * @param {string} dateStr
     * @returns {Date|null}
     */
    function parseReleaseDate(dateStr) {
        const patterns = [
            /\[(\d{2})\.(\d{2})\.(\d{2})\]/,
            /\[(\d{2})\.(\d{2})\.(\d{4})\]/,
            /(\d{2})\.(\d{2})\.(\d{2})/,
            /(\d{2})\.(\d{2})\.(\d{4})/
        ];

        for (const pattern of patterns) {
            const match = dateStr.match(pattern);
            if (match) {
                const [_, day, month, year] = match;
                const fullYear = parseInt(year) < 100 ? 2000 + parseInt(year) : parseInt(year);
                return new Date(fullYear, parseInt(month) - 1, parseInt(day));
            }
        }
        return null;
    }

    /**
     * Validates if a torrent link is eligible for download.
     * @param {HTMLElement} link
     * @returns {boolean}
     */
    function validateTorrentLink(link) {
        if (!link || !link.href) {
            return false;
        }
        const torrentElement = link.closest('td')?.previousElementSibling?.previousElementSibling?.previousElementSibling?.querySelector('a');
        if (!torrentElement) {
            return false;
        }
        const alreadyDownloaded = torrentElement.classList.contains(seedClass) || torrentElement.classList.contains(leechClass);
        return !alreadyDownloaded;
    }

    /**
     * Shows an error message to the user.
     * @param {string} message
     */
    function showError(message) {
        const errorDiv = document.getElementById('error-message');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
            errorDiv.setAttribute('aria-live', 'polite');
        }
        const progressFill = document.getElementById('progress-bar-fill');
        if (progressFill) {
            progressFill.classList.add('error');
        }
    }

    function hideError() {
        const errorDiv = document.getElementById('error-message');
        if (errorDiv) {
            errorDiv.style.display = 'none';
        }
        const progressFill = document.getElementById('progress-bar-fill');
        if (progressFill) {
            progressFill.classList.remove('error');
        }
    }

    /**
     * Gets the table row (<tr>) containing the provided download link.
     * @param {HTMLElement} link
     */
    function getTorrentRowFromLink(link) {
        return link && link.closest('tr');
    }

    /**
     * Adds the highlight for a row if not already present.
     * @param {HTMLElement} link
     */
    function markRowDownloaded(link) {
        const row = getTorrentRowFromLink(link);
        if (row && !row.classList.contains('downloaded-row-fuchsia')) {
            row.classList.add('downloaded-row-fuchsia');
        }
    }

    // ----- UI CREATION & INITIALIZATION -----

    /**
     * Appends the toolbar and progress bar UI to the page.
     */
    function appendInterface() {
        const root = document.querySelector('.spacer_6');
        const buttonsContainer = document.createElement('div');
        buttonsContainer.id = 'buttons-container';

        const label = document.createElement('span');
        label.id = 'buttons-label';
        label.textContent = 'Download: ';
        buttonsContainer.appendChild(label);

        // Generate a button for each month (January to December)
        for (let m = 1; m <= 12; m++) {
            const anchor = document.createElement('a');
            anchor.className = `button-download${getCurrentMonth() === m ? ' current-month' : ''}`;
            anchor.href = "#";
            anchor.textContent = getMonthName(m);
            anchor.dataset.month = getMonthFormatted(m);
            anchor.dataset.type = 'monthly';
            anchor.setAttribute('role', 'button');
            anchor.setAttribute('tabindex', '0');
            anchor.setAttribute('aria-label', `Download torrents from ${getMonthName(m)}`);
            buttonsContainer.appendChild(anchor);
        }

        // Add "Custom Range" button
        const customButton = document.createElement('a');
        customButton.className = 'button-download';
        customButton.href = "#";
        customButton.textContent = 'Custom Range';
        customButton.dataset.type = 'custom';
        customButton.setAttribute('role', 'button');
        customButton.setAttribute('tabindex', '0');
        customButton.setAttribute('aria-label', 'Download torrents from custom date range');
        buttonsContainer.appendChild(customButton);

        // Add control buttons (Cancel, Pause, Resume)
        const controlButtons = document.createElement('div');
        controlButtons.id = 'control-buttons';

        const pauseButton = document.createElement('button');
        pauseButton.id = 'btn-pause';
        pauseButton.className = 'btn-pause';
        pauseButton.textContent = 'Pause';
        pauseButton.setAttribute('aria-label', 'Pause current download');
        controlButtons.appendChild(pauseButton);

        const resumeButton = document.createElement('button');
        resumeButton.id = 'btn-resume';
        resumeButton.className = 'btn-resume';
        resumeButton.textContent = 'Resume';
        resumeButton.style.display = 'none';
        resumeButton.setAttribute('aria-label', 'Resume paused download');
        controlButtons.appendChild(resumeButton);

        const cancelButton = document.createElement('button');
        cancelButton.id = 'btn-cancel';
        cancelButton.className = 'btn-cancel';
        cancelButton.textContent = 'Cancel';
        cancelButton.setAttribute('aria-label', 'Cancel current batch download');
        controlButtons.appendChild(cancelButton);

        buttonsContainer.appendChild(controlButtons);
        root.appendChild(buttonsContainer);

        // Add date range selector
        const dateRangeSelector = document.createElement('div');
        dateRangeSelector.id = 'date-range-selector';

        const startLabel = document.createElement('label');
        startLabel.textContent = 'From:';
        startLabel.setAttribute('for', 'start-date');
        dateRangeSelector.appendChild(startLabel);

        const startDateInput = document.createElement('input');
        startDateInput.id = 'start-date';
        startDateInput.type = 'text';
        startDateInput.placeholder = 'DD.MM.YY';
        startDateInput.setAttribute('aria-label', 'Start date in DD.MM.YY format');
        dateRangeSelector.appendChild(startDateInput);

        const endLabel = document.createElement('label');
        endLabel.textContent = 'To:';
        endLabel.setAttribute('for', 'end-date');
        dateRangeSelector.appendChild(endLabel);

        const endDateInput = document.createElement('input');
        endDateInput.id = 'end-date';
        endDateInput.type = 'text';
        endDateInput.placeholder = 'DD.MM.YY';
        endDateInput.setAttribute('aria-label', 'End date in DD.MM.YY format');
        dateRangeSelector.appendChild(endDateInput);

        const applyButton = document.createElement('button');
        applyButton.id = 'btn-apply-range';
        applyButton.textContent = 'Apply';
        applyButton.setAttribute('aria-label', 'Apply custom date range filter');
        dateRangeSelector.appendChild(applyButton);

        root.appendChild(dateRangeSelector);

        // Setup progress bar container
        const progressContainer = document.createElement('div');
        progressContainer.id = 'progress-container';

        // Progress bar background
        const progressBarOuter = document.createElement('div');
        progressBarOuter.id = 'progress-bar-outer';

        // Progress bar fill
        const progressBarFill = document.createElement('div');
        progressBarFill.id = 'progress-bar-fill';
        progressBarOuter.appendChild(progressBarFill);

        // Progress text (centered)
        const progressText = document.createElement('div');
        progressText.id = 'progress-text';
        progressText.textContent = '0%';
        progressBarOuter.appendChild(progressText);

        progressContainer.appendChild(progressBarOuter);

        // Status text below the progress bar
        const progressStatus = document.createElement('div');
        progressStatus.id = 'progress-status';
        progressStatus.textContent = 'Ready to download...';
        progressStatus.setAttribute('aria-live', 'polite');
        progressContainer.appendChild(progressStatus);

        // Error message area
        const errorMessage = document.createElement('div');
        errorMessage.id = 'error-message';
        progressContainer.appendChild(errorMessage);

        root.appendChild(progressContainer);

        // Check for saved paused state
        const savedState = loadStateFromStorage();
        if (savedState) {
            const resumePrompt = confirm('A paused download was found. Do you want to resume it?');
            if (resumePrompt) {
                restoreDownloadState(savedState);
            } else {
                clearStateFromStorage();
            }
        }
    }

    function toggleControlButtons(show) {
        const controlButtons = document.getElementById('control-buttons');
        if (controlButtons) {
            controlButtons.style.display = show ? 'block' : 'none';
        }
    }

    function updatePauseResumeButtons() {
        const pauseButton = document.getElementById('btn-pause');
        const resumeButton = document.getElementById('btn-resume');
        
        if (downloadState.isPaused) {
            pauseButton.style.display = 'none';
            resumeButton.style.display = 'inline-block';
        } else {
            pauseButton.style.display = 'inline-block';
            resumeButton.style.display = 'none';
        }
    }

    function restoreDownloadState(savedState) {
        resetState();
        downloadState.isPaused = true;
        downloadState.currentMode = savedState.currentMode;
        downloadState.currentFilter = savedState.currentFilter;
        downloadState.startDate = savedState.startDate;
        downloadState.endDate = savedState.endDate;
        downloadState.totalTorrents = savedState.totalTorrents;
        downloadState.currentIndex = savedState.currentIndex;

        // Re-filter torrents based on saved state
        if (savedState.currentMode === 'monthly') {
            prepareDownloads(savedState.currentFilter);
        } else if (savedState.currentMode === 'custom') {
            prepareCustomRangeDownloads(savedState.startDate, savedState.endDate);
        }

        // Update progress to where it was
        downloadState.currentIndex = savedState.currentIndex;
        for (let i = 0; i < savedState.currentIndex; i++) {
            const link = document.querySelectorAll('.download-now')[i];
            if (link) {
                markRowDownloaded(link);
            }
        }
        updateProgressBarVisual(downloadState.currentIndex, downloadState.totalTorrents);
        updatePauseResumeButtons();
        toggleControlButtons(true);
    }

    /**
     * Resets the progress bar and status to the idle state.
     */
    function resetProgressBarIdle() {
        document.getElementById('progress-status').textContent = 'Ready to download...';
        hideError();
        updateProgressBarVisual(0, 0);
        toggleControlButtons(false);
    }

    /**
     * Updates the progress bar fill and percentage text.
     * @param {number} current - The current progress count.
     * @param {number} total - The total number of items.
     * @param {boolean} notorrents - If true, displays the 'No torrents found' state.
     */
    function updateProgressBarVisual(current, total, notorrents) {
        const fill = document.getElementById('progress-bar-fill');
        const text = document.getElementById('progress-text');
        if (notorrents) {
            fill.style.width = '100%';
            fill.classList.add('no-torrents');
            text.textContent = 'No torrents found';
        } else if (total === 0) {
            fill.style.width = '0%';
            fill.classList.remove('no-torrents');
            text.textContent = '0%';
        } else {
            fill.classList.remove('no-torrents');
            const perc = Math.round(100 * current / total);
            fill.style.width = perc + '%';
            text.textContent = perc + '%';
        }
    }

    // ----- DOWNLOAD PREPARATION AND HANDLING -----

    /**
     * Prepares downloads for a specific month filter.
     * @param {string} month - The two-digit month (e.g., "04").
     */
    function prepareDownloads(month) {
        resetState();
        hideError();
        downloadState.currentMode = 'monthly';
        downloadState.currentFilter = month;

        // Remove previous batch markers (does NOT reset row highlighting)
        document.querySelectorAll('.download-now').forEach(elem => elem.classList.remove('download-now'));
        let found = 0;
        
        document.querySelectorAll("a[title='Download']").forEach(link => {
            if (!validateTorrentLink(link)) return;

            try {
                const releaseDateCell = link.closest('td')?.previousElementSibling?.previousElementSibling?.previousElementSibling;
                if (!releaseDateCell) return;
                
                const releaseDate = releaseDateCell.textContent;
                const releaseMonth = getMonthFromReleaseDate(releaseDate);

                if (parseInt(releaseMonth) === parseInt(month)) {
                    link.classList.add("download-now");
                    found++;
                }
            } catch (e) {
                console.warn('Error processing torrent link:', e);
            }
        });

        downloadState.totalTorrents = found;
        const statusDiv = document.getElementById('progress-status');

        if (downloadState.totalTorrents > 0) {
            updateProgressBarVisual(downloadState.currentIndex, downloadState.totalTorrents);
            statusDiv.textContent = `Found ${downloadState.totalTorrents} torrents for ${getMonthName(parseInt(month))}. Starting download...`;
            downloadState.isDownloading = true;
            toggleControlButtons(true);
            setTimeout(startDownload, 500);
        } else {
            updateProgressBarVisual(0, 0, true);
            statusDiv.textContent = `No new torrents found for ${getMonthName(parseInt(month))}.`;
        }
    }

    /**
     * Prepares downloads for a custom date range.
     * @param {string} startDateStr - Start date in DD.MM.YY or DD.MM.YYYY format.
     * @param {string} endDateStr - End date in DD.MM.YY or DD.MM.YYYY format.
     */
    function prepareCustomRangeDownloads(startDateStr, endDateStr) {
        resetState();
        hideError();
        downloadState.currentMode = 'custom';
        downloadState.startDate = startDateStr;
        downloadState.endDate = endDateStr;

        const startDate = parseReleaseDate(startDateStr);
        const endDate = parseReleaseDate(endDateStr);

        if (!startDate || !endDate) {
            showError('Invalid date format. Please use DD.MM.YY format (e.g., 01.01.24 for January 1, 2024)');
            return;
        }

        if (startDate > endDate) {
            showError('Start date must be before or equal to end date');
            return;
        }

        // Remove previous batch markers
        document.querySelectorAll('.download-now').forEach(elem => elem.classList.remove('download-now'));
        let found = 0;

        document.querySelectorAll("a[title='Download']").forEach(link => {
            if (!validateTorrentLink(link)) return;

            try {
                const releaseDateCell = link.closest('td')?.previousElementSibling?.previousElementSibling?.previousElementSibling;
                if (!releaseDateCell) return;

                const releaseDate = releaseDateCell.textContent;
                const parsedReleaseDate = parseReleaseDate(releaseDate);

                if (parsedReleaseDate && parsedReleaseDate >= startDate && parsedReleaseDate <= endDate) {
                    link.classList.add("download-now");
                    found++;
                }
            } catch (e) {
                console.warn('Error processing torrent link:', e);
            }
        });

        downloadState.totalTorrents = found;
        const statusDiv = document.getElementById('progress-status');

        if (downloadState.totalTorrents > 0) {
            updateProgressBarVisual(downloadState.currentIndex, downloadState.totalTorrents);
            statusDiv.textContent = `Found ${downloadState.totalTorrents} torrents for selected date range. Starting download...`;
            downloadState.isDownloading = true;
            toggleControlButtons(true);
            setTimeout(startDownload, 500);
        } else {
            updateProgressBarVisual(0, 0, true);
            statusDiv.textContent = `No new torrents found for the selected date range (${startDateStr} to ${endDateStr}).`;
        }
    }

    /**
     * Sequentially downloads all batch links for the current cycle,
     * highlighting (persistently) each row when downloaded.
     */
    function startDownload() {
        if (downloadState.isCancelled) {
            return;
        }

        if (downloadState.isPaused) {
            saveStateToStorage();
            return;
        }

        const downloadLinks = document.querySelectorAll('.download-now');
        
        if (downloadState.currentIndex >= downloadLinks.length) {
            downloadState.isDownloading = false;
            downloadState.isPaused = false;
            updateProgressBarVisual(downloadState.currentIndex, downloadState.totalTorrents);
            const statusDiv = document.getElementById('progress-status');
            statusDiv.textContent = `Completed downloading ${downloadState.totalTorrents} torrents!`;
            clearStateFromStorage();
            toggleControlButtons(false);
            return;
        }

        const downloadLink = downloadLinks[downloadState.currentIndex];
        if (!downloadLink) {
            downloadState.isDownloading = false;
            showError('Failed to locate download link. Please refresh the page and try again.');
            return;
        }

        try {
            // Mark row as downloaded (fuchsia)
            markRowDownloaded(downloadLink);
            
            // Trigger the download via click
            downloadLink.click();
            
            updateProgressBarVisual(downloadState.currentIndex + 1, downloadState.totalTorrents);
            const statusDiv = document.getElementById('progress-status');
            statusDiv.textContent = `Downloading ${downloadState.currentIndex + 1} of ${downloadState.totalTorrents} torrents...`;
            
            downloadState.currentIndex++;
            
            if (!downloadState.isCancelled && !downloadState.isPaused) {
                downloadState.downloadTimeout = setTimeout(startDownload, downloadDelay);
            }
        } catch (e) {
            showError(`Failed to download torrent: ${e.message}. Please refresh the page and try again.`);
            downloadState.isDownloading = false;
        }
    }

    /**
     * Pauses the current download process.
     */
    function pauseDownload() {
        if (!downloadState.isDownloading || downloadState.isPaused) return;
        
        downloadState.isPaused = true;
        clearTimeout(downloadState.downloadTimeout);
        
        const statusDiv = document.getElementById('progress-status');
        statusDiv.textContent = `Download paused at ${downloadState.currentIndex} of ${downloadState.totalTorrents}. Click Resume to continue.`;
        
        saveStateToStorage();
        updatePauseResumeButtons();
    }

    /**
     * Resumes a paused download.
     */
    function resumeDownload() {
        if (!downloadState.isPaused) return;
        
        downloadState.isPaused = false;
        const statusDiv = document.getElementById('progress-status');
        statusDiv.textContent = `Resuming download from ${downloadState.currentIndex} of ${downloadState.totalTorrents}...`;
        
        clearStateFromStorage();
        updatePauseResumeButtons();
        setTimeout(startDownload, 500);
    }

    /**
     * Cancels the current download process.
     * Keeps progress of already downloaded torrents.
     */
    function cancelDownload() {
        if (!downloadState.isDownloading) return;
        
        downloadState.isCancelled = true;
        downloadState.isDownloading = false;
        downloadState.isPaused = false;
        clearTimeout(downloadState.downloadTimeout);
        
        const statusDiv = document.getElementById('progress-status');
        if (downloadState.currentIndex > 0) {
            statusDiv.textContent = `Download cancelled. ${downloadState.currentIndex} torrents were downloaded before cancellation.`;
        } else {
            statusDiv.textContent = 'Download cancelled. No torrents were downloaded.';
        }
        
        clearStateFromStorage();
        toggleControlButtons(false);
    }

    /**
     * Registers event handlers for download buttons and month selection.
     * Adds row highlight for every manual click on "Download".
     */
    function initEvents() {
        // Highlight every row that is manually clicked for download
        document.querySelectorAll("a[title='Download']").forEach(link => {
            link.addEventListener('click', function() {
                markRowDownloaded(this);
            }, false);
        });

        // Handle month bar click events for automated batch download
        document.getElementById('buttons-container').addEventListener('click', (e) => {
            const target = e.target;
            
            if (target.className.includes('button-download')) {
                e.preventDefault();
                const type = target.dataset.type;
                
                if (type === 'monthly') {
                    resetProgressBarIdle();
                    prepareDownloads(target.dataset.month);
                } else if (type === 'custom') {
                    const dateRangeSelector = document.getElementById('date-range-selector');
                    dateRangeSelector.style.display = dateRangeSelector.style.display === 'none' ? 'block' : 'none';
                }
            }
        });

        // Handle keyboard navigation for download buttons
        document.getElementById('buttons-container').addEventListener('keydown', (e) => {
            const target = e.target;
            
            if ((e.key === 'Enter' || e.key === ' ') && target.className.includes('button-download')) {
                e.preventDefault();
                const type = target.dataset.type;
                
                if (type === 'monthly') {
                    resetProgressBarIdle();
                    prepareDownloads(target.dataset.month);
                } else if (type === 'custom') {
                    const dateRangeSelector = document.getElementById('date-range-selector');
                    dateRangeSelector.style.display = dateRangeSelector.style.display === 'none' ? 'block' : 'none';
                }
            }
        });

        // Handle pause button click
        document.getElementById('btn-pause')?.addEventListener('click', (e) => {
            e.preventDefault();
            pauseDownload();
        });

        document.getElementById('btn-pause')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                pauseDownload();
            }
        });

        // Handle resume button click
        document.getElementById('btn-resume')?.addEventListener('click', (e) => {
            e.preventDefault();
            resumeDownload();
        });

        document.getElementById('btn-resume')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                resumeDownload();
            }
        });

        // Handle cancel button click
        document.getElementById('btn-cancel')?.addEventListener('click', (e) => {
            e.preventDefault();
            cancelDownload();
        });

        document.getElementById('btn-cancel')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                cancelDownload();
            }
        });

        // Handle custom date range application
        document.getElementById('btn-apply-range')?.addEventListener('click', (e) => {
            e.preventDefault();
            const startDate = document.getElementById('start-date').value;
            const endDate = document.getElementById('end-date').value;
            
            if (!startDate || !endDate) {
                showError('Please enter both start and end dates');
                return;
            }
            
            document.getElementById('date-range-selector').style.display = 'none';
            resetProgressBarIdle();
            prepareCustomRangeDownloads(startDate, endDate);
        });

        document.getElementById('btn-apply-range')?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                const startDate = document.getElementById('start-date').value;
                const endDate = document.getElementById('end-date').value;
                
                if (!startDate || !endDate) {
                    showError('Please enter both start and end dates');
                    return;
                }
                
                document.getElementById('date-range-selector').style.display = 'none';
                resetProgressBarIdle();
                prepareCustomRangeDownloads(startDate, endDate);
            }
        });
    }

    // ----- MAIN SCRIPT INITIALIZATION -----

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            appendInterface();
            resetProgressBarIdle();
            initEvents();
        });
    } else {
        appendInterface();
        resetProgressBarIdle();
        initEvents();
    }

})();
