const PRIORITY_RE = /^\(([A-Z])\)\s+/;
const COMPLETED_RE = /^x\s+/;
const DATE_RE = /^(\d{4}-\d{2}-\d{2})\s+/;
const COMPLETED_PRIORITY_RE = /(?:^|\s)pri:([A-Z])\s*$/;

function pad(value) {
    return `${value}`.padStart(2, '0');
}

export function today() {
    const date = new Date();
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * A single todo.txt line.
 *
 * The parser keeps the parts that this extension edits (completion state,
 * priority and dates) separate from the free-form task text. Everything else
 * is preserved verbatim in the text, including projects and contexts.
 */
export class TodoTxtItem {
    constructor(line = '') {
        this.complete = false;
        this.completedDate = null;
        this.priority = null;
        this.creationDate = null;
        this.text = '';
        this.projects = [];
        this.contexts = [];
        this._parse(`${line}`.trim());
    }

    _parse(line) {
        let rest = line;

        if (COMPLETED_RE.test(rest)) {
            this.complete = true;
            rest = rest.replace(COMPLETED_RE, '');

            const completed = rest.match(DATE_RE);
            if (completed !== null) {
                this.completedDate = completed[1];
                rest = rest.slice(completed[0].length);
            }

            // Some clients keep the priority in front of a completed task.
            const priority = rest.match(PRIORITY_RE);
            if (priority !== null) {
                this.priority = priority[1];
                rest = rest.slice(priority[0].length);
            }

            // The todo.txt CLI stores completed priorities as a "pri:X" token.
            const completedPriority = rest.match(COMPLETED_PRIORITY_RE);
            if (completedPriority !== null) {
                this.priority ??= completedPriority[1];
                rest = rest.slice(0, completedPriority.index).trimEnd();
            }
        } else {
            const priority = rest.match(PRIORITY_RE);
            if (priority !== null) {
                this.priority = priority[1];
                rest = rest.slice(priority[0].length);
            }
        }

        const created = rest.match(DATE_RE);
        if (created !== null) {
            this.creationDate = created[1];
            rest = rest.slice(created[0].length);
        }

        this.text = rest.trim();
        this.projects = this._extractTokens('+');
        this.contexts = this._extractTokens('@');
    }

    _extractTokens(sigil) {
        const tokens = [];
        for (const word of this.text.split(/\s+/)) {
            if (word.length > 1 && word.startsWith(sigil))
                tokens.push(word.slice(1));
        }
        return tokens;
    }

    markDone(date = today()) {
        this.complete = true;
        this.completedDate = date;
    }

    toString() {
        const parts = [];

        if (this.complete) {
            parts.push('x', this.completedDate ?? today());
            if (this.creationDate !== null)
                parts.push(this.creationDate);
            parts.push(this._completedText());
        } else {
            if (this.priority !== null)
                parts.push(`(${this.priority})`);
            if (this.creationDate !== null)
                parts.push(this.creationDate);
            parts.push(this.text);
        }

        return parts.filter(part => part !== '').join(' ');
    }

    _completedText() {
        if (this.priority === null)
            return this.text;
        if (COMPLETED_PRIORITY_RE.test(this.text))
            return this.text;
        return `${this.text} pri:${this.priority}`.trim();
    }
}

export function comparePriority(a, b) {
    if (a.priority === b.priority)
        return 0;
    if (a.priority === null)
        return 1;
    if (b.priority === null)
        return -1;
    return a.priority.localeCompare(b.priority);
}
