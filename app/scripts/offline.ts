import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {QuoteApp} from '@/components/quote/QuoteApp';
import '@/styles.css';
import '@/dashboard.css';
createRoot(document.getElementById('root')).render(createElement(QuoteApp));
