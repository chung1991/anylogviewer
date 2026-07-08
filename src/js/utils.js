/**
 * Utility functions for the log viewer
 */

class Utils {
    /**
     * Parse aviator log date string and convert to Date object
     * @param {string} aviatorDateString - Date string from aviator logs
     * @returns {Date} Parsed date object
     */
    static parseLogDate(aviatorDateString) {
        // "2024-12-03T13:17:10.2640 -08:00" => "2024-12-03T13:17:10.264-08:00"
        const fixedDateString = aviatorDateString.replace(/(\.\d{3})\d+\s*/, "$1");
        let output = new Date(fixedDateString);
        if (isNaN(output.getTime())) {
            return new Date("2000-01-01T00:00:00.000Z"); // Default date
        }
        return output;
    }

    /**
     * Generate a random HSL color
     * @returns {string} HSL color string
     */
    static generateRandomColor() {
        const hue = Math.random() * 360; // Random hue
        const saturation = 50 + Math.random() * 30; // Strong saturation
        const lightness = 40 + Math.random() * 20; // Dim lightness
        return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
    }

    /**
     * Generate a random color pair with good contrast (background and foreground)
     * @returns {Object} Object containing backgroundColor and textColor
     */
    static generateRandomColorPair() {
        const hue = Math.random() * 360; // Random hue
        const saturation = 65 + Math.random() * 25; // Strong saturation for vibrancy
        
        // Create a medium-light background color
        const backgroundLightness = 75 + Math.random() * 15; // Light background (75-90%)
        const backgroundColor = `hsl(${hue}, ${saturation}%, ${backgroundLightness}%)`;
        
        // Create a dark foreground color for good contrast
        const textLightness = 15 + Math.random() * 15; // Dark text (15-30%)
        const textColor = `hsl(${hue}, ${saturation + 10}%, ${textLightness}%)`;
        
        return {
            backgroundColor,
            textColor
        };
    }

    /**
     * Generate a dark theme color pair with good contrast
     * @returns {Object} Object containing backgroundColor and textColor
     */
    static generateDarkColorPair() {
        const hue = Math.random() * 360; // Random hue
        const saturation = 60 + Math.random() * 30; // Strong saturation
        
        // Create a dark background color
        const backgroundLightness = 20 + Math.random() * 15; // Dark background (20-35%)
        const backgroundColor = `hsl(${hue}, ${saturation}%, ${backgroundLightness}%)`;
        
        // Create a light foreground color for good contrast
        const textLightness = 85 + Math.random() * 10; // Light text (85-95%)
        const textColor = `hsl(${hue}, ${saturation - 10}%, ${textLightness}%)`;
        
        return {
            backgroundColor,
            textColor
        };
    }

    /**
     * Extract thread ID from log line text
     * @param {string} lineText - Log line text
     * @returns {string|null} Thread ID or null if not found
     */
    static extractThreadId(lineText) {
        const threadMatch = lineText.match(/\:T(\d+)/);
        return threadMatch ? threadMatch[1] : null;
    }

    /**
     * Remove timestamp from log line
     * @param {string} line - Log line with timestamp
     * @returns {string} Log line without timestamp
     */
    static removeTimestamp(line) {
        return line.replace(/.+\..+\:\d+\:T\d+/, '');
    }

    /**
     * Calculate similarity between two strings
     * @param {string} str1 - First string
     * @param {string} str2 - Second string
     * @returns {number} Similarity ratio (0-1)
     */
    static calculateSimilarity(str1, str2) {
        let matches = 0;
        let minLength = Math.min(str1.length, str2.length);
        
        for (let i = 0; i < minLength; i++) {
            if (str1[i] === str2[i]) {
                matches++;
            }
        }
        
        return matches / Math.max(str1.length, str2.length);
    }

    /**
     * Binary search to find largest element less than target
     * @param {*} target - Target value to search for
     * @param {Array} list - Sorted array to search in
     * @returns {*} Largest element less than target, or null if not found
     */
    static bsearch(target, list) {
        let l = 0;
        let r = list.length - 1;
        let rs = null;
        while (l <= r) {
            const m = Math.floor((l + r) / 2);
            if (list[m] < target) {
                rs = list[m];
                l = m + 1;
            } else {
                r = m - 1;
            }
        }
        return rs;
    }

    /**
     * Sort events by name and start time
     * @param {Array} events - Array of event objects
     * @returns {Array} Sorted array of events
     */
    static sortEvents(events) {
        // Step 1: Group events by name
        const grouped = Object.values(
            events.reduce((acc, event) => {
                if (!acc[event.name]) {
                    acc[event.name] = [];
                }
                acc[event.name].push(event);
                return acc;
            }, {})
        );

        // Step 2: Sort each group by start time
        grouped.forEach(group => {
            group.sort((a, b) => new Date(a.start) - new Date(b.start));
        });

        // Step 3: Sort groups by the earliest start time in each group
        grouped.sort((groupA, groupB) => {
            const earliestA = new Date(groupA[0].start);
            const earliestB = new Date(groupB[0].start);
            return earliestA - earliestB;
        });

        // Step 4: Flatten the sorted groups back into a single array
        return grouped.flat();
    }

    /**
     * Create and manage tooltips for elements
     * @param {jQuery} element - Element to attach tooltip to
     * @param {string|Object} data - Tooltip content or event object
     */
    static addTooltip(element, data) {
        const tooltip = $("<div>").addClass("tooltip");
        element.hover(
            function() {
                if (typeof data === "string") {
                    tooltip.text(data);
                } else { 
                    let endMessage = data.endMessage ? data.endMessage + "\n\n" : "";
                    tooltip.text(`Summary: ${data.summary}\n\nStart: ${data.start}\n\nEnd: ${data.end}\n\n${endMessage}Line: ${data.line}`);
                }
                $("body").append(tooltip);
                tooltip.show();
            },
            function() {
                tooltip.hide().remove();
            }
        );
        element.mousemove(e => {
            tooltip.css({ top: e.pageY + 10, left: e.pageX + 10 });
        });
    }
}
