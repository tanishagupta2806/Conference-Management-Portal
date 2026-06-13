/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
            },
            colors: {
                // Vibrant, modern Indigo-Violet primary palette
                // Vibrant, modern Indigo-Violet primary palette (Mapped dynamically)
                indigo: {
                    50: 'rgb(var(--color-indigo-50) / <alpha-value>)',
                    100: 'rgb(var(--color-indigo-100) / <alpha-value>)',
                    200: 'rgb(var(--color-indigo-200) / <alpha-value>)',
                    300: 'rgb(var(--color-indigo-300) / <alpha-value>)',
                    400: 'rgb(var(--color-indigo-400) / <alpha-value>)',
                    500: 'rgb(var(--color-indigo-500) / <alpha-value>)',
                    600: 'rgb(var(--color-indigo-600) / <alpha-value>)',
                    700: 'rgb(var(--color-indigo-700) / <alpha-value>)',
                    800: 'rgb(var(--color-indigo-800) / <alpha-value>)',
                    900: 'rgb(var(--color-indigo-900) / <alpha-value>)',
                },
                violet: {
                    50: 'rgb(var(--color-violet-50) / <alpha-value>)',
                    100: 'rgb(var(--color-violet-100) / <alpha-value>)',
                    200: 'rgb(var(--color-violet-200) / <alpha-value>)',
                    300: 'rgb(var(--color-violet-300) / <alpha-value>)',
                    400: 'rgb(var(--color-violet-400) / <alpha-value>)',
                    500: 'rgb(var(--color-violet-500) / <alpha-value>)',
                    600: 'rgb(var(--color-violet-600) / <alpha-value>)',
                    700: 'rgb(var(--color-violet-700) / <alpha-value>)',
                    800: 'rgb(var(--color-violet-800) / <alpha-value>)',
                    900: 'rgb(var(--color-violet-900) / <alpha-value>)',
                },
                // Variables mapped dynamically in index.css (Inverts on .light class)
                slate: {
                    50: 'rgb(var(--color-slate-50) / <alpha-value>)',
                    100: 'rgb(var(--color-slate-100) / <alpha-value>)',
                    200: 'rgb(var(--color-slate-200) / <alpha-value>)',
                    300: 'rgb(var(--color-slate-300) / <alpha-value>)',
                    400: 'rgb(var(--color-slate-400) / <alpha-value>)',
                    500: 'rgb(var(--color-slate-500) / <alpha-value>)',
                    600: 'rgb(var(--color-slate-600) / <alpha-value>)',
                    700: 'rgb(var(--color-slate-700) / <alpha-value>)',
                    800: 'rgb(var(--color-slate-800) / <alpha-value>)',
                    900: 'rgb(var(--color-slate-900) / <alpha-value>)',
                    950: 'rgb(var(--color-slate-950) / <alpha-value>)',
                },
                white: 'rgb(var(--color-white) / <alpha-value>)',
                black: 'rgb(var(--color-black) / <alpha-value>)'
            },
            animation: {
                'fade-in': 'fadeIn 0.5s ease-out',
                'fade-in-up': 'fadeInUp 0.5s ease-out forwards',
                'blob': 'blob 7s infinite',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                fadeInUp: {
                    '0%': { opacity: '0', transform: 'translateY(10px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                blob: {
                    '0%': { transform: 'translate(0px, 0px) scale(1)' },
                    '33%': { transform: 'translate(30px, -50px) scale(1.1)' },
                    '66%': { transform: 'translate(-20px, 20px) scale(0.9)' },
                    '100%': { transform: 'translate(0px, 0px) scale(1)' },
                }
            }
        },
    },
    plugins: [],
}
