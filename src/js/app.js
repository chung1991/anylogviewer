/**
 * Main application logic for the log viewer
 */

class LogViewerApp {
    constructor() {
        this.initializeComponents();
        this.initializeState();
        this.setupEventHandlers();
        this.loadPresets();
    }

    /**
     * Initialize application components
     */
    initializeComponents() {
        // UI Elements
        this.elements = {
            eventListContainer: $(".event-list"),
            textViewerContainer: $(".text-viewer"),
            loadingIndicator: $(".loading"),
            filterTextInput: $("#filter-text"),
            clearFilterButton: $("#clear-filter"),
            toggleDraftButton: $("#toggle-draft-btn"),
            toggleLogButton: $("#toggle-log-btn"),
            focusHighlightButton: $("#focus-highlight-btn"),
            draftContainer: $(".draft-container"),
            presetSelector: $("#preset-selector"),
            uploadButton: $("#upload-btn"),
            fileInput: $("#file-input"),
            contextMenu: $(".context-menu"),
            draftTextarea: $(".draft-textarea")
        };

        // Core components
        this.logAnalyzer = null;
        this.eventTimeline = new EventTimeline(this.elements.eventListContainer);
        this.textViewer = new TextViewer(this.elements.textViewerContainer);
        this.contextMenuManager = new ContextMenuManager(this.elements.contextMenu);
    }

    /**
     * Initialize application state
     */
    initializeState() {
        this.state = {
            fileContent: "",
            selectedPreset: null,
            isTextViewerOpen: false,
            focusMode: "show-all" // "show-all", "focus-highlight", "focus-range"
        };
    }

    /**
     * Setup event handlers
     */
    setupEventHandlers() {
        // File upload
        this.elements.uploadButton.click(() => this.elements.fileInput.click());
        this.elements.fileInput.on("change", (e) => this.handleFileUpload(e));

        // Preset selection
        this.elements.presetSelector.change(() => this.handlePresetChange());

        // UI toggles
        this.elements.toggleLogButton.on("click", () => this.toggleTextViewer());
        this.elements.toggleDraftButton.on("click", () => this.toggleDraft());
        this.elements.focusHighlightButton.on("click", () => this.cycleFocusMode());

        // Filtering
        this.elements.filterTextInput.on("input", () => this.handleFilter());
        this.elements.clearFilterButton.on("click", () => this.clearFilter());

        // Auto-scrolling for event list
        this.setupAutoScroll();

        // Component callbacks
        this.eventTimeline.setLineClickCallback((lineNumber) => this.textViewer.scrollToLine(lineNumber));
        this.textViewer.setContextMenuCallback((data) => this.handleTextViewerContextMenu(data));

        // Context menu setup
        this.setupContextMenu();

        // Hide context menu on outside click
        $(document).on("click keydown", (e) => {
            if (e.type === "click" || (e.type === "keydown" && e.key === "Escape")) {
                this.elements.contextMenu.hide();
            }
        });
    }

    /**
     * Load presets from configuration
     */
    loadPresets() {
        try {
            // Populate the dropdown with preset names
            Object.keys(CONFIG.PRESETS).forEach((key, index) => {
                const option = $("<option>").val(key).text(key);
                if (index === 0) {
                    option.prop("selected", true);
                    this.state.selectedPreset = CONFIG.PRESETS[key];
                    this.logAnalyzer = new LogAnalyzer(this.state.selectedPreset);
                }
                this.elements.presetSelector.append(option);
            });
        } catch (error) {
            alert("Failed to load rule presets");
        }
    }

    /**
     * Handle file upload
     */
    handleFileUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        this.elements.loadingIndicator.show();
        this.resetAllHighlights();

        const reader = new FileReader();
        reader.onload = (event) => {
            this.state.fileContent = event.target.result;
            this.processLogFile();
            this.elements.loadingIndicator.hide();
            this.elements.filterTextInput.show();
        };
        reader.readAsText(file);
    }

    /**
     * Process the loaded log file
     */
    processLogFile() {
        if (!this.logAnalyzer || !this.state.fileContent) return;

        const events = this.logAnalyzer.analyzeEvents(this.state.fileContent);
        this.eventTimeline.populateEventList(events);
        this.textViewer.populateTextViewer(this.state.fileContent);
    }

    /**
     * Handle preset change
     */
    handlePresetChange() {
        this.resetAllHighlights();
        const selectedKey = this.elements.presetSelector.val();
        this.state.selectedPreset = CONFIG.PRESETS[selectedKey];
        this.logAnalyzer = new LogAnalyzer(this.state.selectedPreset);

        if (this.state.fileContent) {
            this.processLogFile();
        }
    }

    /**
     * Toggle text viewer visibility
     */
    toggleTextViewer() {
        this.state.isTextViewerOpen = !this.state.isTextViewerOpen;
        if (this.state.isTextViewerOpen) {
            this.elements.textViewerContainer.css("flex", "1");
            this.elements.eventListContainer.css("flex", "0");
        } else {
            this.elements.textViewerContainer.css("flex", "0");
            this.elements.eventListContainer.css("flex", "1");
        }
    }

    /**
     * Toggle draft container
     */
    toggleDraft() {
        if (this.elements.draftContainer.is(":visible")) {
            this.elements.draftContainer.removeClass("open").hide();
        } else {
            this.elements.draftContainer.addClass("open").show();
        }
    }

    /**
     * Cycle through focus modes
     */
    cycleFocusMode() {
        switch (this.state.focusMode) {
            case "show-all":
                this.state.focusMode = "focus-highlight";
                this.elements.focusHighlightButton.text("Focus Highlight 2");
                this.textViewer.updateTextViewer(this.textViewer.getFilteredLines('highlight'));
                break;
            
            case "focus-highlight":
                this.state.focusMode = "focus-range";
                this.elements.focusHighlightButton.text("Show All");
                this.textViewer.updateTextViewer(this.textViewer.getFilteredLines('range'));
                break;
            
            case "focus-range":
                this.state.focusMode = "show-all";
                this.elements.focusHighlightButton.text("Focus Highlight");
                this.textViewer.updateTextViewer(this.textViewer.getFilteredLines('all'));
                break;
        }
    }

    /**
     * Handle text filtering
     */
    handleFilter() {
        const filterText = this.elements.filterTextInput.val();
        if (filterText.length > 0) {
            this.elements.clearFilterButton.show();
            this.textViewer.filterLines(filterText);
        } else {
            this.elements.clearFilterButton.hide();
            this.textViewer.clearFilter();
        }
    }

    /**
     * Clear text filter
     */
    clearFilter() {
        this.elements.filterTextInput.val("");
        this.elements.clearFilterButton.hide();
        this.textViewer.clearFilter();
    }

    /**
     * Setup auto-scrolling for event list
     */
    setupAutoScroll() {
        this.elements.eventListContainer.on('mousemove', (event) => {
            const containerOffset = this.elements.eventListContainer.offset();
            const mouseX = event.pageX - containerOffset.left;
            const mouseY = event.pageY - containerOffset.top;

            // Right edge
            if (mouseX > this.elements.eventListContainer.width() - CONFIG.SENSITIVITY) {
                this.elements.eventListContainer.scrollLeft(this.elements.eventListContainer.scrollLeft() + 10);
            }

            // Left edge
            if (mouseX < CONFIG.SENSITIVITY) {
                this.elements.eventListContainer.scrollLeft(this.elements.eventListContainer.scrollLeft() - 10);
            }

            // Bottom edge
            if (mouseY > this.elements.eventListContainer.height() - CONFIG.SENSITIVITY) {
                this.elements.eventListContainer.scrollTop(this.elements.eventListContainer.scrollTop() + 10);
            }

            // Top edge
            if (mouseY < CONFIG.SENSITIVITY) {
                this.elements.eventListContainer.scrollTop(this.elements.eventListContainer.scrollTop() - 10);
            }
        });
    }

    /**
     * Setup context menu handlers
     */
    setupContextMenu() {
        // Event list context menu
        this.elements.eventListContainer.on("contextmenu", ".timestamp", (e) => {
            this.handleEventListContextMenu(e);
        });
    }

    /**
     * Handle event list context menu
     */
    handleEventListContextMenu(e) {
        e.preventDefault();

        const selectedText = window.getSelection().toString().trim();
        if (!selectedText) {
            return; // No selection, don't show context menu
        }

        const selectedLines = selectedText.split(/\n/).map(line => line.trim()).filter(line => line.length > 0);
        if (selectedLines.length === 0) {
            return; // No valid lines selected
        }

        // Get the selected rows more accurately
        const selectedRows = this._getSelectedEventRows(selectedLines);
        
        if (selectedRows.length > 0) {
            this.contextMenuManager.showTimelineMenu(e, selectedRows, this.eventTimeline);
        }
    }

    /**
     * Get selected event rows based on selected text lines
     * @private
     */
    _getSelectedEventRows(selectedLines) {
        const selectedRows = [];
        let currentSearchIndex = 0;
        
        $("table.event-table tr").each(function() {
            const row = $(this);
            const timestampCell = row.find("td.timestamp");
            
            if (timestampCell.length > 0 && currentSearchIndex < selectedLines.length) {
                const cellText = timestampCell.text().trim();
                const targetLine = selectedLines[currentSearchIndex];
                
                // Check if this row's timestamp matches the current target line
                if (cellText.includes(targetLine) || targetLine.includes(cellText)) {
                    selectedRows.push(row[0]);
                    currentSearchIndex++;
                }
            }
        });
        
        return selectedRows;
    }

    /**
     * Handle text viewer context menu
     */
    handleTextViewerContextMenu(data) {
        // Enhance data with multi-line selection information
        const enhancedData = this._enhanceContextMenuData(data);
        this.contextMenuManager.showTextViewerMenu(enhancedData, this.textViewer, this.elements.draftTextarea);
    }

    /**
     * Enhance context menu data with multi-line selection information
     * @private
     */
    _enhanceContextMenuData(data) {
        const enhancedData = { ...data };
        
        if (data.selectedText && data.selectedText.includes('\n')) {
            // Multi-line selection detected
            const selectedLines = data.selectedText.split('\n');
            enhancedData.isMultiLineSelection = true;
            enhancedData.selectedLineCount = selectedLines.length;
            enhancedData.startLineNumber = data.lineNumber;
            enhancedData.endLineNumber = data.lineNumber + selectedLines.length - 1;
            enhancedData.selectedLineNumbers = [];
            
            for (let i = 0; i < selectedLines.length; i++) {
                enhancedData.selectedLineNumbers.push(data.lineNumber + i);
            }
        } else {
            // Single line selection
            enhancedData.isMultiLineSelection = false;
            enhancedData.selectedLineCount = 1;
            enhancedData.startLineNumber = data.lineNumber;
            enhancedData.endLineNumber = data.lineNumber;
            enhancedData.selectedLineNumbers = [data.lineNumber];
        }
        
        return enhancedData;
    }

    /**
     * Reset all highlights
     */
    resetAllHighlights() {
        this.eventTimeline.resetHighlights();
        this.textViewer.clearAllHighlights();
    }
}

/**
 * Context menu management
 */
class ContextMenuManager {
    constructor(contextMenu) {
        this.contextMenu = contextMenu;
        this.initializeElements();
    }

    initializeElements() {
        this.elements = {
            copy: $("#copy-option"),
            copyDraft: $("#copy-draft-option"),
            filter: $("#filter-option"),
            highlight: $("#highlight-option"),
            highlightSimilar: $("#highlight-similar-option"),
            highlightThread: $("#highlight-thread-option"),
            clearHighlight: $("#clear-highlight-option"),
            timelineHighlight: $("#timeline-highlight-option")
        };
    }

    showTimelineMenu(event, selectedRows, eventTimeline) {
        this.hideAllExcept(this.elements.timelineHighlight);
        
        const highlightedRows = eventTimeline.getHighlightedRows();
        this.elements.timelineHighlight.text(highlightedRows ? "Unhighlight" : "Highlight");
        
        this.elements.timelineHighlight.off("click").on("click", () => {
            if (highlightedRows) {
                eventTimeline.clearHighlightedRows();
            } else {
                eventTimeline.setHighlightedRows(new Set(selectedRows));
            }
            this.contextMenu.hide();
        });

        this.showMenu(event);
    }

    showTextViewerMenu(data, textViewer, draftTextarea) {
        this.showAllExcept(this.elements.timelineHighlight);

        // Setup handlers
        this.setupCopyHandler(data.selectedText);
        this.setupCopyDraftHandler(data, draftTextarea);
        this.setupFilterHandler(data.selectedText);
        this.setupHighlightHandler(data, textViewer);
        this.setupHighlightSimilarHandler(data, textViewer);
        this.setupHighlightThreadHandler(data, textViewer);
        this.setupClearHighlightHandler(textViewer);

        this.showMenu(data.event);
    }

    setupCopyHandler(selectedText) {
        this.elements.copy.off("click").on("click", () => {
            navigator.clipboard.writeText(selectedText);
            this.contextMenu.hide();
        });
    }

    setupCopyDraftHandler(data, draftTextarea) {
        this.elements.copyDraft.off("click").on("click", () => {
            let draftText = this.getDraftText(data);
            if (draftText) {
                draftTextarea.val(function(index, currentValue) {
                    return currentValue + draftText;
                });
            }
            this.contextMenu.hide();
        });
    }

    setupFilterHandler(selectedText) {
        this.elements.filter.off("click").on("click", () => {
            $("#filter-text").val(selectedText).trigger("input");
            this.contextMenu.hide();
        });
    }

    setupHighlightHandler(data, textViewer) {
        // Update text based on whether it's multi-line or single line selection
        let isHighlighted;
        let buttonText;
        
        if (data.isMultiLineSelection) {
            // For multi-line, check if any of the selected lines are highlighted
            isHighlighted = data.selectedLineNumbers.some(lineNumber => 
                textViewer.isLineHighlighted(lineNumber)
            );
            buttonText = isHighlighted ? 
                `Unhighlight ${data.selectedLineCount} Lines` : 
                `Highlight ${data.selectedLineCount} Lines`;
        } else {
            // Single line behavior (existing logic)
            isHighlighted = textViewer.isLineHighlighted(data.lineNumber);
            buttonText = isHighlighted ? "Unhighlight" : "Highlight";
        }
        
        this.elements.highlight.text(buttonText);
        
        this.elements.highlight.off("click").on("click", () => {
            if (data.isMultiLineSelection) {
                if (isHighlighted) {
                    // Unhighlight: remove individual line highlights for selected lines
                    data.selectedLineNumbers.forEach(lineNumber => {
                        if (textViewer.isLineHighlighted(lineNumber)) {
                            textViewer.unhighlightLine(lineNumber);
                        }
                    });
                    // Also clear any multi-line ranges that might affect these lines
                    textViewer.clearMultiLineRanges();
                } else {
                    // Highlight multiple lines using the new method
                    textViewer.highlightSelectedLines(
                        data.selectedText, 
                        data.startLineNumber
                    );
                }
            } else {
                // Single line behavior (existing logic)
                if (textViewer.isLineHighlighted(data.lineNumber)) {
                    textViewer.unhighlightLine(data.lineNumber);
                } else {
                    textViewer.highlightLine(data.lineNumber);
                }
            }
            this.contextMenu.hide();
        });
    }

    setupHighlightSimilarHandler(data, textViewer) {
        this.elements.highlightSimilar.off("click").on("click", () => {
            textViewer.highlightSimilarLines(data.lineText);
            this.contextMenu.hide();
        });
    }

    setupHighlightThreadHandler(data, textViewer) {
        if (data.threadId) {
            this.elements.highlightThread.text(
                textViewer.isThreadHighlighted(data.threadId) ? 
                `Unhighlight Thread ${data.threadId}` : 
                `Highlight Thread ${data.threadId}`
            );
            this.elements.highlightThread.show();
            
            this.elements.highlightThread.off("click").on("click", () => {
                if (textViewer.isThreadHighlighted(data.threadId)) {
                    textViewer.unhighlightThread(data.threadId);
                } else {
                    textViewer.highlightThread(data.threadId);
                }
                this.contextMenu.hide();
            });
        } else {
            this.elements.highlightThread.hide();
        }
    }

    setupClearHighlightHandler(textViewer) {
        this.elements.clearHighlight.off("click").on("click", () => {
            textViewer.clearAllHighlights();
            this.contextMenu.hide();
        });
    }

    getDraftText(data) {
        let draftText = "\n-----\n";
        
        if (data.isMultiLineSelection) {
            // Handle multi-line selection more accurately
            const selectedLines = data.selectedText.split('\n');
            selectedLines.forEach((line, index) => {
                const lineNumber = data.startLineNumber + index;
                // Get the actual line from the text viewer or use the selected text
                const actualLine = this._getLineFromTextViewer(lineNumber) || line;
                draftText += actualLine + "\n";
            });
        } else {
            // Single line selection
            const actualLine = this._getLineFromTextViewer(data.lineNumber) || data.lineText;
            draftText += actualLine + "\n";
        }
        
        return draftText;
    }

    /**
     * Helper method to get the actual line text from the text viewer
     * @private
     */
    _getLineFromTextViewer(lineNumber) {
        const lineElement = $(".text-viewer").find(`div.text-line[data-line="${lineNumber}"]`);
        if (lineElement.length > 0) {
            return lineElement.text();
        }
        return null;
    }

    showMenu(event) {
        this.contextMenu.css({
            top: event.pageY,
            left: event.pageX,
            display: "block"
        });
    }

    hideAllExcept(...elementsToShow) {
        Object.values(this.elements).forEach(element => element.hide());
        elementsToShow.forEach(element => element.show());
    }

    showAllExcept(...elementsToHide) {
        Object.values(this.elements).forEach(element => element.show());
        elementsToHide.forEach(element => element.hide());
    }
}

// Initialize the application when document is ready
$(document).ready(() => {
    new LogViewerApp();
});
