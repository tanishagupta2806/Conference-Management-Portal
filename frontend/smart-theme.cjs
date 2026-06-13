const fs = require('fs');
const path = require('path');

const UI_DIR = path.join(__dirname, 'src');

const replacements = {
    // Backgrounds
    'bg-slate-900': 'bg-slate-50 dark:bg-slate-900',
    'bg-slate-800': 'bg-white dark:bg-slate-800',
    'bg-slate-700': 'bg-slate-100 dark:bg-slate-700',
    // Background Opacity/Blur variants
    'bg-slate-800/70': 'bg-slate-50 dark:bg-slate-800/70',   // Inputs! (White card > slate-50 input)
    'bg-slate-900/60': 'bg-white/80 dark:bg-slate-900/60',
    'bg-slate-800/50': 'bg-white/50 dark:bg-slate-800/50',
    'bg-slate-700/50': 'bg-slate-100/50 dark:bg-slate-700/50',
    'bg-slate-700/30': 'bg-slate-200/50 dark:bg-slate-700/30',
    // Borders
    'border-slate-800': 'border-slate-200 dark:border-slate-800',
    'border-slate-700': 'border-slate-200 dark:border-slate-700',
    'border-slate-600': 'border-slate-300 dark:border-slate-600',
    'border-slate-700/50': 'border-slate-200/50 dark:border-slate-700/50',
    // Text
    'text-slate-200': 'text-slate-800 dark:text-slate-200',
    'text-slate-300': 'text-slate-700 dark:text-slate-300',
    'text-slate-400': 'text-slate-600 dark:text-slate-400',
    'text-slate-500': 'text-slate-500 dark:text-slate-500',
    // We handle text-white separately for contextual safety
    // Hover states
    'hover:bg-slate-800': 'hover:bg-slate-50 dark:hover:bg-slate-800',
    'hover:bg-slate-700': 'hover:bg-slate-100 dark:hover:bg-slate-700',
    'hover:bg-slate-800/50': 'hover:bg-slate-100/50 dark:hover:bg-slate-800/50',
    // Dividers
    'divide-slate-700': 'divide-slate-200 dark:divide-slate-700',
    'divide-slate-800': 'divide-slate-200 dark:divide-slate-800',
};

const DANGEROUS_PREFIXES = ['bg-indigo', 'bg-violet', 'bg-emerald', 'bg-sky', 'bg-rose', 'bg-red', 'bg-green'];

function processDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            processDir(fullPath);
        } else if (fullPath.endsWith('.jsx')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let originalContent = content;
            
            // 1. First, find all className="" or className={``} strings
            // We use a regex that captures the contents of className="..." or className={`...`}
            const classNameRegex = /className=(?:["']([^"']+)["']|\{`([^`]+)`\})/g;
            
            content = content.replace(classNameRegex, (match, p1, p2) => {
                let classString = p1 || p2;
                let originalString = classString;
                
                // Safety check: is this a colored button?
                const isColoredButton = DANGEROUS_PREFIXES.some(prefix => classString.includes(prefix));
                
                // Replace normal slate colors safely
                for (const [key, value] of Object.entries(replacements)) {
                    // Match the utility exactly, don't match substrings (e.g. text-slate-800 shouldn't match slate-80)
                    // and ensure we don't double replace if dark: variant exists
                    const rgx = new RegExp(`(?<!dark:)\\b${key}\\b`, 'g');
                    classString = classString.replace(rgx, value);
                }
                
                // Handle text-white contextually
                if (!isColoredButton && classString.includes('text-white') && !classString.includes('dark:text-white')) {
                    // It's a text-white on a non-colored background (likely a card or app background). Map it!
                    classString = classString.replace(/\btext-white\b/g, 'text-slate-900 dark:text-white');
                }

                // Handle gradients (global backgrounds)
                if (classString.includes('from-slate-950') && !classString.includes('dark:from-slate-950')) {
                    classString = classString.replace(/\bfrom-slate-950\b/g, 'from-slate-100 dark:from-slate-950');
                    classString = classString.replace(/\bto-slate-950\b/g, 'to-slate-100 dark:to-slate-950');
                    classString = classString.replace(/\bvia-\[#1a1040\]\b/g, 'via-slate-50 dark:via-[#1a1040]');
                    classString = classString.replace(/\bvia-\[#0f0d1a\]\b/g, 'via-slate-50 dark:via-[#0f0d1a]');
                }

                if (p1) return `className="${classString}"`;
                if (p2) return `className={\`${classString}\`}`;
                return match;
            });

            if (content !== originalContent) {
                fs.writeFileSync(fullPath, content);
            }
        }
    }
}

processDir(UI_DIR);
console.log('✅ Context-Aware Theme applied successfully!');
