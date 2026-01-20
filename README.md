# Audionews.org Releases Downloader - Tampermonkey Script

[![Install](https://img.shields.io/badge/Install-Click%20Here-brightgreen.svg)](https://raw.githubusercontent.com/trevonerd/tampermonkey-audionews.org-releases-downloader/master/script.js)

A powerful Tampermonkey userscript that enables batch downloading of torrents from Audionews.org with advanced features like progress tracking, pause/resume, custom date ranges, and more.

![Screenshot](https://cdn.jsdelivr.net/gh/trevonerd/tampermonkey-audionews.org-releases-downloader@master/audionews.org_releases_downloader_screenshot.png)

## Features

### Core Functionality
- **Batch Download**: Download multiple torrents with one click
- **Monthly Filtering**: Download all releases from a specific month
- **Custom Date Ranges**: Select any date range to download torrents from
- **Progress Tracking**: Real-time progress bar with status updates
- **Row Highlighting**: Downloaded rows are highlighted in fuchsia for easy tracking

### Advanced Features
- **Pause & Resume**: Pause downloads anytime and resume later (persists across page refreshes)
- **Cancel Downloads**: Cancel batch downloads while keeping progress of completed downloads
- **Error Handling**: User-friendly error messages with clear guidance
- **Smart Filtering**: Automatically skips already seeded or leeched torrents
- **LocalStorage Persistence**: Resume interrupted downloads even after closing the browser

### Accessibility
- Full keyboard navigation support
- Screen reader friendly with ARIA labels
- Visible focus indicators
- Semantic HTML structure

## Installation

### Automatic Installation (Recommended)

1. Click the green **Install** button above
2. Tampermonkey will open automatically
3. Click "Install" in the Tampermonkey popup
4. Visit https://audionews.org/tracker.php to start using the script

### Manual Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) extension for your browser
2. Download the script: [script.js](https://raw.githubusercontent.com/trevonerd/tampermonkey-audionews.org-releases-downloader/master/script.js)
3. Open Tampermonkey dashboard
4. Click the "+" button to create a new script
5. Paste the script content and save
6. Visit https://audionews.org/tracker.php to start using the script

## Usage

### Monthly Downloads

1. Navigate to any page on Audionews.org tracker
2. You'll see a toolbar with month buttons (January through December)
3. Click on any month button to download all new releases from that month
4. The script will:
   - Filter torrents by the selected month
   - Skip torrents you've already downloaded (seeded/leeched)
   - Start downloading with a 500ms delay between downloads
   - Highlight downloaded rows in fuchsia

**Example**: Click "January" to download all January releases that you haven't downloaded yet.

### Custom Date Range Downloads

1. Click the **"Custom Range"** button in the toolbar
2. Enter start date in DD.MM.YY format (e.g., `01.01.24` for January 1, 2024)
3. Enter end date in DD.MM.YY format (e.g., `15.01.24` for January 15, 2024)
4. Click **"Apply"** to start the download
5. The script will download all torrents within your selected date range

**Supported Date Formats**:
- `[DD.MM.YY]` - e.g., `[01.01.24]`
- `[DD.MM.YYYY]` - e.g., `[01.01.2024]`
- `DD.MM.YY` - e.g., `01.01.24`
- `DD.MM.YYYY` - e.g., `01.01.2024`

### Pause & Resume

#### Pausing Downloads
1. While downloads are in progress, click the **"Pause"** button
2. Downloads will stop immediately
3. Progress is saved to localStorage
4. You can close the browser or navigate away

#### Resuming Downloads
1. Return to any Audionews.org tracker page
2. If there's a paused download, you'll see a confirmation prompt
3. Click **OK** to resume, or cancel to start fresh
4. Alternatively, click the **"Resume"** button when it appears

**Note**: Paused state persists across page refreshes and browser restarts.

### Canceling Downloads

1. While downloads are in progress, click the **"Cancel"** button
2. Downloads will stop immediately
3. Already downloaded torrents remain highlighted and downloaded
4. The status will show how many were completed before cancellation

### Manual Downloads

You can still manually download individual torrents:
- Click on any "Download" link as usual
- The row will be highlighted in fuchsia to mark it as downloaded
- Manual downloads are tracked just like batch downloads

## Configuration

The script can be configured by editing the source code:

### Download Delay
```javascript
const downloadDelay = 500; // Delay in milliseconds between downloads
```
Adjust this value to control the speed of batch downloads.

### CSS Classes for Downloaded Status
```javascript
const seedClass = 'seedmed'; // Class for seeded torrents
const leechClass = 'leechmed'; // Class for leeched torrents
```
These classes are used to identify torrents you've already downloaded.

## Keyboard Shortcuts

The script supports full keyboard navigation:

| Action | Shortcut |
|--------|----------|
| Navigate to buttons | `Tab` / `Shift+Tab` |
| Activate button | `Enter` or `Space` |
| Focus next element | `Tab` |
| Focus previous element | `Shift+Tab` |

All buttons are accessible via keyboard and have visible focus indicators.

## Troubleshooting

### "No new torrents found for [month]"
- This means all torrents for that month are already downloaded (seeded or leeched)
- Check if the torrents are actually downloaded or if they're marked incorrectly

### "Invalid date format"
- Ensure dates are in DD.MM.YY format
- Examples: `01.01.24`, `15.06.23`, `31.12.22`
- You can use 2 or 4 digit years (24 or 2024)

### "Start date must be before or equal to end date"
- Make sure your start date is not after your end date
- Use the same date for both if you want a single day

### Downloads pause unexpectedly
- Check if you have a network connection
- Refresh the page and try resuming
- Check the error message in the status area

### Progress bar not updating
- Refresh the page
- Check if there are JavaScript errors in browser console (F12)
- Ensure Tampermonkey is enabled and the script is installed

### Row highlighting not working
- Make sure you're on a tracker page (`/tracker.php`)
- Check that the page structure hasn't changed
- Try refreshing the page

### Can't resume paused download
- Check if localStorage is enabled in your browser
- Make sure you're on the same domain (audionews.org)
- Try starting a fresh download instead

## Version History

### Version 4.0.0 (Current)
- ✨ Added pause/resume functionality with localStorage persistence
- ✨ Added cancel download button (keeps completed downloads)
- ✨ Added custom date range selection
- ✨ Enhanced error handling with user-friendly messages
- ✨ Improved accessibility with keyboard navigation and ARIA labels
- ✨ Added "Custom Range" button with date picker
- ✨ Added localStorage for state persistence
- 🐛 Fixed various edge cases in date parsing
- 🔧 Improved code structure and maintainability

### Version 3.1.1
- Fixed progress bar visual issues
- Improved status message formatting

### Version 3.0.0
- Added monthly download buttons
- Added progress bar with percentage
- Added row highlighting for downloaded torrents
- Improved UI styling

### Version 2.0.0
- Initial batch download functionality
- Basic filtering for seeded/leeched torrents

## Browser Support

- ✅ Chrome/Chromium (with Tampermonkey)
- ✅ Firefox (with Tampermonkey)
- ✅ Edge (with Tampermonkey)
- ✅ Safari (with Tampermonkey)
- ✅ Opera (with Tampermonkey)

## Requirements

- Tampermonkey extension (or similar userscript manager)
- JavaScript enabled
- localStorage enabled (for pause/resume functionality)

## Credits

Developed by Marco Trevisani <marco.trevisani81@gmail.com>

## License

This script is provided as-is for personal use. Please respect Audionews.org's terms of service and community guidelines.

## Contributing

Feel free to submit issues, feature requests, or pull requests on the GitHub repository.

## Changelog

See [Version History](#version-history) above for recent changes.

---

**Note**: This script is designed to enhance your experience on Audionews.org. Please use it responsibly and respect the community's guidelines.
