/**
 * Text viewer functionality for displaying log content
 */

class TextViewer {
    constructor(container) {
        this.container = container;
        this.originalLines = [];
        this.highlightedLinesMap = new Map();
        this.highlightedThreadsMap = new Map();
        this.highlightedMultiLineRanges = new Map(); // For multi-line highlighting ranges
        this.onContextMenu = null;
    }

    /**
     * Set callback for context menu events
     * @param {Function} callback - Function to call on context menu
     */
    setContextMenuCallback(callback) {
        this.onContextMenu = callback;
    }

    /**
     * Populate text viewer with log content
     * @param {string} text - Raw log text
     */
    populateTextViewer(text) {
        this.originalLines = text.split("\n");
        this.updateTextViewer(this.originalLines.map((line, idx) => ({ line, idx: idx + 1 })));
    }

    /**
     * Update text viewer with indexed lines and apply highlights
     * @param {Array} indexedLines - Array of {line, idx} objects
     */
    updateTextViewer(indexedLines) {
        this.container.empty();
        indexedLines.forEach(({ line, idx }) => {
            const lineEl = $(`<div class="text-line" data-line="${idx}">${idx}: ${line}</div>`);
            this._updateHighlight(lineEl);
            this.container.append(lineEl);
        });

        // Attach context menu handler
        this._attachContextMenuHandler();
    }

    /**
     * Scroll to a specific line number
     * @param {number} lineNumber - Line number to scroll to
     */
    scrollToLine(lineNumber) {
        const target = this.container.find(`[data-line="${lineNumber}"]`);
        if (target.length) {
            this.container.scrollTop(target.position().top + this.container.scrollTop());
            target.addClass("highlight");
            setTimeout(() => target.removeClass("highlight"), 2000);
        }
    }

    /**
     * Filter lines based on search text
     * @param {string} filterText - Text to filter by
     */
    filterLines(filterText) {
        const filtered = this.originalLines
            .map((line, idx) => ({ line, idx: idx + 1 }))
            .filter(entry => entry.line.toLowerCase().includes(filterText.toLowerCase()));
        this.updateTextViewer(filtered);
    }

    /**
     * Reset filter and show all lines
     */
    clearFilter() {
        this.updateTextViewer(this.originalLines.map((line, idx) => ({ line, idx: idx + 1 })));
    }

    /**
     * Highlight a specific line
     * @param {number} lineNumber - Line number to highlight
     * @param {Object|string} colorPair - Object with backgroundColor and textColor properties, or legacy single color string
     */
    highlightLine(lineNumber, colorPair = null) {
        if (!colorPair) {
            colorPair = Utils.generateRandomColorPair();
        } else if (typeof colorPair === 'string') {
            // Legacy support: convert single color to color pair
            colorPair = {
                backgroundColor: colorPair,
                textColor: this._getContrastColor(colorPair)
            };
        }
        this.highlightedLinesMap.set(lineNumber, colorPair);
        this.updateHighlights();
    }

    /**
     * Highlight multiple lines at once
     * @param {Array} lineNumbers - Array of line numbers to highlight
     * @param {Object|string} colorPair - Object with backgroundColor and textColor properties, or legacy single color string
     * @returns {string} rangeId - Unique identifier for this multi-line range
     */
    highlightLines(lineNumbers, colorPair = null) {
        if (!Array.isArray(lineNumbers) || lineNumbers.length === 0) {
            return null;
        }

        if (!colorPair) {
            colorPair = Utils.generateRandomColorPair();
        } else if (typeof colorPair === 'string') {
            // Legacy support: convert single color to color pair
            colorPair = {
                backgroundColor: colorPair,
                textColor: this._getContrastColor(colorPair)
            };
        }

        // Generate unique range ID
        const rangeId = `range_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // Store the range
        this.highlightedMultiLineRanges.set(rangeId, {
            lines: new Set(lineNumbers),
            colorPair: colorPair
        });

        this.updateHighlights();
        return rangeId;
    }

    /**
     * Highlight lines based on selected text (for context menu)
     * @param {string} selectedText - The selected text from user selection
     * @param {number} startLineNumber - Starting line number of the selection
     * @param {Object|string} colorPair - Object with backgroundColor and textColor properties
     * @returns {string} rangeId - Unique identifier for this multi-line range
     */
    highlightSelectedLines(selectedText, startLineNumber, colorPair = null) {
        if (!selectedText || !selectedText.trim()) {
            return null;
        }

        const selectedLines = selectedText.split(/\n/);
        const lineNumbers = [];
        
        // Validate that we have enough lines in the original content
        const maxAvailableLines = Math.min(selectedLines.length, this.originalLines.length - startLineNumber + 1);
        
        // Find the actual line numbers that match the selected text
        for (let i = 0; i < maxAvailableLines; i++) {
            const targetLineNumber = startLineNumber + i;
            if (targetLineNumber >= 1 && targetLineNumber <= this.originalLines.length) {
                lineNumbers.push(targetLineNumber);
            }
        }

        if (lineNumbers.length === 0) {
            return null; // No valid lines to highlight
        }

        return this.highlightLines(lineNumbers, colorPair);
    }

    /**
     * Remove highlight from a line
     * @param {number} lineNumber - Line number to unhighlight
     */
    unhighlightLine(lineNumber) {
        this.highlightedLinesMap.delete(lineNumber);
        this.updateHighlights();
    }

    /**
     * Remove highlight from a multi-line range
     * @param {string} rangeId - Range ID to unhighlight
     */
    unhighlightRange(rangeId) {
        this.highlightedMultiLineRanges.delete(rangeId);
        this.updateHighlights();
    }

    /**
     * Remove all multi-line ranges
     */
    clearMultiLineRanges() {
        this.highlightedMultiLineRanges.clear();
        this.updateHighlights();
    }

    /**
     * Highlight similar lines based on a reference line
     * @param {string} referenceLineText - Text of the reference line
     */
    highlightSimilarLines(referenceLineText) {
        const cleanedLineText = Utils.removeTimestamp(referenceLineText);
        let selectedColorPair = Utils.generateRandomColorPair();
        
        this.container.find(".text-line").each((index, element) => {
            const currentLineText = Utils.removeTimestamp($(element).text());
            if (Utils.calculateSimilarity(cleanedLineText, currentLineText) > 0.5) {
                const lineNum = $(element).data("line");
                this.highlightedLinesMap.set(lineNum, selectedColorPair);
            }
        });
        this.updateHighlights();
    }

    /**
     * Highlight all lines from a specific thread
     * @param {string} threadId - Thread ID to highlight
     * @param {Object|string} colorPair - Object with backgroundColor and textColor properties, or legacy single color string
     */
    highlightThread(threadId, colorPair = null) {
        if (!colorPair) {
            colorPair = Utils.generateDarkColorPair(); // Use dark theme for thread highlighting
        } else if (typeof colorPair === 'string') {
            // Legacy support: convert single color to color pair
            colorPair = {
                backgroundColor: colorPair,
                textColor: this._getContrastColor(colorPair)
            };
        }
        this.highlightedThreadsMap.set(threadId, colorPair);
        this.updateHighlights();
    }

    /**
     * Remove highlight from a thread
     * @param {string} threadId - Thread ID to unhighlight
     */
    unhighlightThread(threadId) {
        this.highlightedThreadsMap.delete(threadId);
        this.updateHighlights();
    }

    /**
     * Check if a line is highlighted (either individually or as part of a range)
     * @param {number} lineNumber - Line number to check
     * @returns {boolean} True if line is highlighted
     */
    isLineHighlighted(lineNumber) {
        // Check individual line highlights
        if (this.highlightedLinesMap.has(lineNumber)) {
            return true;
        }
        
        // Check multi-line range highlights
        for (const range of this.highlightedMultiLineRanges.values()) {
            if (range.lines.has(lineNumber)) {
                return true;
            }
        }
        
        return false;
    }

    /**
     * Check if a thread is highlighted
     * @param {string} threadId - Thread ID to check
     * @returns {boolean} True if thread is highlighted
     */
    isThreadHighlighted(threadId) {
        return this.highlightedThreadsMap.has(threadId);
    }

    /**
     * Get information about current highlights
     * @returns {Object} Information about all current highlights
     */
    getHighlightInfo() {
        return {
            individualLines: Array.from(this.highlightedLinesMap.keys()),
            multiLineRanges: Array.from(this.highlightedMultiLineRanges.entries()).map(([id, range]) => ({
                id,
                lines: Array.from(range.lines),
                colorPair: range.colorPair
            })),
            threads: Array.from(this.highlightedThreadsMap.keys()),
            totalHighlightedLines: this._getTotalHighlightedLinesCount()
        };
    }

    /**
     * Get total count of highlighted lines (including overlaps)
     * @private
     */
    _getTotalHighlightedLinesCount() {
        const allHighlightedLines = new Set();
        
        // Add individual line highlights
        this.highlightedLinesMap.forEach((_, lineNumber) => {
            allHighlightedLines.add(lineNumber);
        });
        
        // Add multi-line range highlights
        this.highlightedMultiLineRanges.forEach((range) => {
            range.lines.forEach(lineNumber => {
                allHighlightedLines.add(lineNumber);
            });
        });
        
        // Add thread highlights (approximate, would need to scan all lines)
        // For now, just return the count without thread lines
        
        return allHighlightedLines.size;
    }

    /**
     * Clear all highlights
     */
    clearAllHighlights() {
        this.highlightedLinesMap.clear();
        this.highlightedThreadsMap.clear();
        this.highlightedMultiLineRanges.clear();
        this.updateHighlights();
    }

    /**
     * Update all highlights
     */
    updateHighlights() {
        this.container.find(".text-line").each((index, element) => {
            this._updateHighlight($(element));
        });
    }

    /**
     * Get filtered lines based on highlights
     * @param {string} mode - Filter mode: 'highlight', 'range', or 'all'
     * @returns {Array} Filtered lines
     */
    getFilteredLines(mode = 'all') {
        switch (mode) {
            case 'highlight':
                return this.originalLines
                    .map((line, idx) => ({ line, idx: idx + 1 }))
                    .filter(({ line, idx }) => {
                        // Check if line is directly highlighted
                        if (this.highlightedLinesMap.has(idx)) {
                            return true;
                        }
                        
                        // Check if line is part of a multi-line range
                        for (const range of this.highlightedMultiLineRanges.values()) {
                            if (range.lines.has(idx)) {
                                return true;
                            }
                        }
                        
                        // Check if line belongs to a highlighted thread
                        const threadId = Utils.extractThreadId(line);
                        if (threadId && this.highlightedThreadsMap.has(threadId)) {
                            return true;
                        }
                        
                        return false;
                    });
            
            case 'range':
                // Find first and last highlighted line numbers
                let firstHighlightIdx = Number.MAX_SAFE_INTEGER;
                let lastHighlightIdx = Number.MIN_SAFE_INTEGER;
                
                // Check directly highlighted lines
                this.highlightedLinesMap.forEach((_, lineIdx) => {
                    firstHighlightIdx = Math.min(firstHighlightIdx, lineIdx);
                    lastHighlightIdx = Math.max(lastHighlightIdx, lineIdx);
                });
                
                // Check multi-line range highlights
                this.highlightedMultiLineRanges.forEach((range) => {
                    range.lines.forEach((lineIdx) => {
                        firstHighlightIdx = Math.min(firstHighlightIdx, lineIdx);
                        lastHighlightIdx = Math.max(lastHighlightIdx, lineIdx);
                    });
                });
                
                return this.originalLines
                    .map((line, idx) => ({ line, idx: idx + 1 }))
                    .filter(({ _, idx }) => idx >= firstHighlightIdx && idx <= lastHighlightIdx);
            
            default:
                return this.originalLines.map((line, idx) => ({ line, idx: idx + 1 }));
        }
    }

    /**
     * Update highlight for a specific line element
     * @private
     */
    _updateHighlight(lineEl) {
        const lineNumber = lineEl.data("line");
        const lineText = lineEl.text();

        // Reset styles first
        lineEl.css({ 
            color: "inherit", 
            backgroundColor: "transparent" 
        });

        // Check if line is directly highlighted (highest priority)
        const lineHighlight = this.highlightedLinesMap.get(lineNumber);
        if (lineHighlight) {
            lineEl.css({ 
                backgroundColor: lineHighlight.backgroundColor,
                color: lineHighlight.textColor 
            });
            return; // Line highlight takes precedence over everything else
        }

        // Check if line is part of a multi-line range (second priority)
        for (const range of this.highlightedMultiLineRanges.values()) {
            if (range.lines.has(lineNumber)) {
                lineEl.css({ 
                    backgroundColor: range.colorPair.backgroundColor,
                    color: range.colorPair.textColor 
                });
                return; // Multi-line range highlight takes precedence over thread highlight
            }
        }

        // Check if line belongs to a highlighted thread (lowest priority)
        const threadId = Utils.extractThreadId(lineText);
        if (threadId && this.highlightedThreadsMap.has(threadId)) {
            const threadHighlight = this.highlightedThreadsMap.get(threadId);
            lineEl.css({ 
                backgroundColor: threadHighlight.backgroundColor,
                color: threadHighlight.textColor 
            });
        }
    }

    /**
     * Get a contrasting color for the given background color (for legacy support)
     * @private
     * @param {string} backgroundColor - Background color to get contrast for
     * @returns {string} Contrasting text color
     */
    _getContrastColor(backgroundColor) {
        // Simple contrast logic: return white or black based on perceived brightness
        // This is a simplified version for legacy support
        const rgb = this._hexToRgb(backgroundColor) || this._hslToRgb(backgroundColor);
        if (!rgb) return '#ffffff'; // Default to white if parsing fails
        
        // Calculate perceived brightness
        const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
        return brightness > 128 ? '#000000' : '#ffffff';
    }

    /**
     * Convert hex color to RGB (for legacy support)
     * @private
     */
    _hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    }

    /**
     * Convert HSL color to RGB (for legacy support)
     * @private
     */
    _hslToRgb(hsl) {
        const match = hsl.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
        if (!match) return null;
        
        const h = parseInt(match[1]) / 360;
        const s = parseInt(match[2]) / 100;
        const l = parseInt(match[3]) / 100;
        
        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1/6) return p + (q - p) * 6 * t;
            if (t < 1/2) return q;
            if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
            return p;
        };
        
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        
        return {
            r: Math.round(hue2rgb(p, q, h + 1/3) * 255),
            g: Math.round(hue2rgb(p, q, h) * 255),
            b: Math.round(hue2rgb(p, q, h - 1/3) * 255)
        };
    }

    /**
     * Attach context menu handler to text lines
     * @private
     */
    _attachContextMenuHandler() {
        this.container.off("contextmenu", ".text-line");
        this.container.on("contextmenu", ".text-line", (e) => {
            e.preventDefault();
            
            if (this.onContextMenu) {
                const lineEl = $(e.currentTarget);
                const lineNumber = lineEl.data("line");
                const lineText = lineEl.text();
                const threadId = Utils.extractThreadId(lineText);
                const selectedText = window.getSelection().toString().trim();
                
                this.onContextMenu({
                    event: e,
                    lineNumber,
                    lineText,
                    threadId,
                    selectedText,
                    lineElement: lineEl
                });
            }
        });
    }
}
