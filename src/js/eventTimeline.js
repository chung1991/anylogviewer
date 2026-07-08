/**
 * Event timeline/table functionality
 */

class EventTimeline {
    constructor(container) {
        this.container = container;
        this.highlightedRows = null;
        this.onLineClick = null;
    }

    /**
     * Set callback for when a line is clicked
     * @param {Function} callback - Function to call when line is clicked
     */
    setLineClickCallback(callback) {
        this.onLineClick = callback;
    }

    /**
     * Populate the event list with timeline data
     * @param {Array} events - Array of event objects
     */
    populateEventList(events) {
        this.container.empty();
        if (events.length === 0) { 
            return;
        }

        // Sort and group events by name
        events = Utils.sortEvents(events);
        const groupedEvents = this._groupEventsByName(events);

        // Collect all unique timestamps for Y-axis (rounded by seconds)
        const timestamps = this._collectUniqueTimestamps(events);

        // Create a background color map for events
        const colorMap = this._createColorMap(events);

        // Create the table
        this._createTable(groupedEvents, timestamps, events, colorMap);
    }

    /**
     * Update highlights on the timeline
     */
    updateHighlights() {
        this.container.find(".event-table tr").each((index, element) => {
            let row = $(element);
            if (this.highlightedRows && this.highlightedRows.has(row[0])) {
                row.find('td').each(function () {
                    if (!$(this).attr("background-colorized")) {
                        $(this).css("background-color", "lightgray");
                    }
                });
            } else {
                row.find('td').each(function () {
                    if (!$(this).attr("background-colorized")) {
                        $(this).css("background-color", "#f8f9fa");
                    }
                });
            }
        });
    }

    /**
     * Reset timeline highlights
     */
    resetHighlights() {
        this.highlightedRows = null;
        this.updateHighlights();
    }

    /**
     * Set highlighted rows
     * @param {Set} rows - Set of row elements to highlight
     */
    setHighlightedRows(rows) {
        this.highlightedRows = rows;
        this.updateHighlights();
    }

    /**
     * Clear highlighted rows
     */
    clearHighlightedRows() {
        this.highlightedRows = null;
        this.updateHighlights();
    }

    /**
     * Get highlighted rows
     * @returns {Set|null} Set of highlighted rows or null
     */
    getHighlightedRows() {
        return this.highlightedRows;
    }

    /**
     * Group events by name
     * @private
     */
    _groupEventsByName(events) {
        const groupedEvents = {};
        events.forEach(event => {
            if (!groupedEvents[event.name]) {
                groupedEvents[event.name] = [];
            }
            groupedEvents[event.name].push(event);
        });
        return groupedEvents;
    }

    /**
     * Collect all unique timestamps
     * @private
     */
    _collectUniqueTimestamps(events) {
        return [...new Set(
            events.flatMap(event => [
                new Date(event.start).toISOString().slice(0, 19),
                event.end ? new Date(event.end).toISOString().slice(0, 19) : new Date(event.start).toISOString().slice(0, 19)
            ])
        )].sort();
    }

    /**
     * Create color map for events
     * @private
     */
    _createColorMap(events) {
        const colorMap = {};
        events.forEach(event => {
            if (!colorMap[event.name]) {
                colorMap[event.name] = Utils.generateRandomColor();
            }
        });
        return colorMap;
    }

    /**
     * Create the main table structure
     * @private
     */
    _createTable(groupedEvents, timestamps, events, colorMap) {
        const table = $("<table>").addClass("event-table");
        
        // Create header row
        const headerRow = this._createHeaderRow(groupedEvents);
        table.append(headerRow);

        // Add rows for timestamps
        timestamps.forEach(timestamp => {
            const row = this._createTimestampRow(timestamp, events, colorMap);
            table.append(row);
        });

        this.container.append(table);
    }

    /**
     * Create header row
     * @private
     */
    _createHeaderRow(groupedEvents) {
        const headerRow = $("<tr>");

        // Empty top-left cell
        headerRow.append($("<th>").css({
            width: "100px",
            position: "sticky",
            top: "0",
            left: "0",
            zIndex: 2,
            background: "#fff"
        }));

        // Generate the header cells for each event group
        Object.keys(groupedEvents).forEach(name => {
            const group = groupedEvents[name];
            const cell = $("<th>")
                .text(name)
                .attr("colspan", group.length)
                .css({
                    position: "sticky",
                    top: "0",
                    background: "#fff",
                    zIndex: 1,
                    textAlign: "center",
                    width: `${40 * group.length}px`
                });
            Utils.addTooltip(cell, name);
            headerRow.append(cell);
        });

        return headerRow;
    }

    /**
     * Create a timestamp row
     * @private
     */
    _createTimestampRow(timestamp, events, colorMap) {
        const row = $("<tr>");

        // Create time cell
        const timeCell = $("<td>")
            .addClass("timestamp")
            .text(timestamp)
            .css({
                textAlign: "right",
                verticalAlign: "bottom",
                fontSize: "12px",
                paddingRight: "5px",
                paddingBottom: "5px",
                position: "sticky",
                left: "0",
                background: "#fff",
                zIndex: 1
            });

        row.append(timeCell);
        const separator = $("<div>").addClass("separator");
        timeCell.append(separator);

        // Add event instance cells
        events.forEach(event => {
            const cell = this._createEventCell(event, timestamp, colorMap);
            row.append(cell);
        });

        return row;
    }

    /**
     * Create an event cell
     * @private
     */
    _createEventCell(event, timestamp, colorMap) {
        const cell = $("<td>");

        const eventStart = new Date(event.start).toISOString().slice(0, 19);
        let eventEnd = null;
        let eventHasNoEnd = false;
        
        if (event.end) {
            eventEnd = new Date(event.end).toISOString().slice(0, 19);
        } else {
            eventHasNoEnd = true;
            eventEnd = timestamp; // Use current timestamp as fallback
        }

        if (eventStart <= timestamp && eventEnd >= timestamp) {
            const assignedBackgroundColor = colorMap[event.name];
            const eventStartCell = eventStart === timestamp;
            
            if (!eventStartCell) {
                if (eventHasNoEnd) {
                    cell.addClass("grayed-diagonal");
                } else {
                    cell.removeClass("grayed-diagonal");
                    cell.attr("background-colorized", true);
                    cell.css("background-color", assignedBackgroundColor);
                }
                cell.css("border-bottom", `0px`);
            } else {
                cell.css("border-bottom", `2px solid ${assignedBackgroundColor}`);
            }
            
            cell.css("cursor", `pointer`);

            // Tooltip functionality
            Utils.addTooltip(cell, event);
            
            // Click handler
            cell.click(() => {
                if (this.onLineClick) {
                    this.onLineClick(event.line);
                }
            });
        }

        return cell;
    }
}
