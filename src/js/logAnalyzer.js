/**
 * Log analysis functionality
 */

class LogAnalyzer {
    constructor(presets) {
        this.presets = presets;
    }

    /**
     * Analyze log content and extract events based on current preset
     * @param {string} fileContent - Raw log file content
     * @returns {Array} Array of event objects
     */
    analyzeEvents(fileContent) {
        const lines = fileContent.split('\n');
        let prevEvent = "";
        let prevHashes = {};
        let outEvent = "";
        let data = [];
        let timeList = [];
        let coldStarts = [];
        let lineNumber = 0;

        const rules = this.presets;

        for (let line of lines) {
            lineNumber += 1;
            const lineMatch = line.match(/([-:T.0-9]+ [-+:0-9]+) (.*)/);
            if (!lineMatch) {
                continue;
            }

            const ts = lineMatch[1];
            const formattedTs = Utils.parseLogDate(ts);
            const logMsg = lineMatch[2];

            // Special regex for application life cycle
            timeList.push(formattedTs);
            if (logMsg.match("Application STARTED")) {
                coldStarts.push({ time: formattedTs, line: lineNumber });
            }

            // Process each rule
            for (let key in rules) {
                const rule = rules[key];
                const regex = rule.regex;
                const logMatches = logMsg.match(regex);
                let end_regex = "";
                
                if (Object.hasOwn(rule, "end_regex")) {
                    end_regex = rule.end_regex;
                }

                if (logMatches) {
                    outEvent = rule.message;
                    for (let i = 1; i < logMatches.length; i++) {
                        if (outEvent) {
                            outEvent += " ";
                        }
                        outEvent += logMatches[i];
                    }

                    const repeatEvent = (outEvent === prevEvent);
                    const repeatEventInconsecutive = (outEvent === prevHashes[key]);
                    
                    if (!repeatEvent && !repeatEventInconsecutive) {
                        const startTime = Utils.parseLogDate(ts);
                        const endTime = startTime;
                        const startTimeUtc = startTime.toISOString();
                        let endTimeUtc = endTime.toISOString();
                        
                        if (Object.hasOwn(rule, "end_regex")) {
                            endTimeUtc = null;
                        }

                        const newEvent = { 
                            name: key, 
                            summary: outEvent, 
                            endMessage: "", 
                            start: startTimeUtc, 
                            end: endTimeUtc, 
                            line: lineNumber 
                        };
                        data.push(newEvent);
                    }
                    
                    prevEvent = outEvent;
                    prevHashes[key] = outEvent;
                    break;
                } else if (Object.hasOwn(rule, "end_regex") && Object.hasOwn(rule, "end_message")) {
                    const endLogMatches = logMsg.match(end_regex);
                    if (endLogMatches) {
                        for (let log of data) {
                            if (log.name === key && log.end === null) {
                                let endEvent = rule.end_message;
                                for (let i = 1; i < endLogMatches.length; i++) {
                                    if (endEvent) {
                                        endEvent += " ";
                                    }
                                    endEvent += endLogMatches[i];
                                }
                                const time = Utils.parseLogDate(ts);
                                log.end = time.toISOString();
                                log.endMessage = endEvent;
                                break;
                            }
                        }
                        break;
                    }
                }
            }
        }

        // Special handler for application life cycle
        this._processApplicationSessions(coldStarts, timeList, data);

        return data;
    }

    /**
     * Process application session events
     * @private
     */
    _processApplicationSessions(coldStarts, timeList, data) {
        for (let i = 0; i < coldStarts.length; i++) {
            let startTime = coldStarts[i].time;
            let lineNumber = coldStarts[i].line;
            let nextStartTime = i < coldStarts.length - 1 ? coldStarts[i + 1].time : null;
            
            // Find the time closest and less than one-min-earlier's nextStartTime.
            let endTime = nextStartTime ? 
                Utils.bsearch(new Date(nextStartTime.getTime() - 30000), timeList) : null;
            
            const newEvent = { 
                name: "app_session", 
                summary: "Application session start", 
                endMessage: endTime ? "Application session end" : null,
                start: startTime.toISOString(), 
                end: endTime ? endTime.toISOString() : null, 
                line: lineNumber 
            };
            data.push(newEvent);
        }
    }
}
