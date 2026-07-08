# Log Viewer - Refactored

A modular and maintainable log viewer application for analyzing aviator logs with event timeline visualization.

## Structure

The application has been refactored from a single HTML file into a modular structure:

```
LogViewer/
├── index.html                 # Main HTML file
├── aviatorLogTimeline.html     # Original file (preserved)
├── src/
│   ├── css/
│   │   └── styles.css         # All CSS styles
│   └── js/
│       ├── config.js          # Configuration and presets
│       ├── utils.js           # Utility functions
│       ├── logAnalyzer.js     # Log analysis functionality
│       ├── eventTimeline.js   # Event timeline/table component
│       ├── textViewer.js      # Text viewer component
│       └── app.js             # Main application logic
└── README.md                  # This file
```

## Components

### 1. Configuration (`config.js`)
- Contains all application configuration
- Stores event presets for different log types
- Easy to modify without touching application logic

### 2. Utilities (`utils.js`)
- Common utility functions used across components
- Date parsing, color generation, string similarity
- Binary search and sorting algorithms

### 3. Log Analyzer (`logAnalyzer.js`)
- Responsible for parsing log files
- Extracts events based on configured presets
- Handles special cases like application sessions

### 4. Event Timeline (`eventTimeline.js`)
- Manages the event timeline visualization
- Creates and manages the event table
- Handles timeline highlighting and interactions

### 5. Text Viewer (`textViewer.js`)
- Manages the text display area
- Handles line highlighting and filtering
- Manages context menu interactions for text

### 6. Main Application (`app.js`)
- Orchestrates all components
- Manages application state
- Handles UI events and component communication
- Contains context menu management

## Benefits of Refactoring

### 1. **Separation of Concerns**
- Each file has a single responsibility
- CSS, JavaScript, and configuration are separated
- Components are loosely coupled

### 2. **Maintainability**
- Easy to locate and modify specific functionality
- Clear structure makes debugging easier
- Individual components can be tested separately

### 3. **Reusability**
- Components can be reused in other applications
- Utility functions are generic and reusable
- Configuration is externalized

### 4. **Scalability**
- Easy to add new features without affecting existing code
- Components can be extended independently
- New presets can be added without code changes

### 5. **Code Organization**
- Logical grouping of related functionality
- Clear naming conventions
- Consistent code structure

## Usage

1. Open `index.html` in a web browser
2. Select a preset from the dropdown
3. Upload a log file using the "Upload File" button
4. Use the various tools to analyze the logs:
   - Toggle between timeline and text view
   - Filter log lines
   - Highlight lines, threads, or similar content
   - Focus on highlighted content
   - Copy content to draft area

## Adding New Features

### Adding a New Preset
Edit `src/js/config.js` and add your preset to the `CONFIG.PRESETS` object.

### Adding New Utility Functions
Add functions to the `Utils` class in `src/js/utils.js`.

### Extending Components
Each component class can be extended or modified independently:
- `LogAnalyzer` for new log parsing logic
- `EventTimeline` for timeline enhancements
- `TextViewer` for text display features

### Modifying Styles
All styles are centralized in `src/css/styles.css` with clear section organization.

## Migration Notes

The original functionality has been preserved while improving the code structure. All features from the original `aviatorLogTimeline.html` are available in the refactored version.

The original file is preserved as `aviatorLogTimeline.html` for reference and backup purposes.
