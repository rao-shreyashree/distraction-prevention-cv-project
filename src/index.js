import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/overlays.css';

window.addEventListener('error', (event) => {
  	console.error('Global error:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
	console.error('Unhandled promise rejection:', event.reason);
});

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
	<React.StrictMode>
		<App />
	</React.StrictMode>
);


if (process.env.NODE_ENV === 'development') 
{
	const reportWebVitals = (metric) => {
		console.log(metric);
	};

	if ('PerformanceObserver' in window) {
		const observer = new PerformanceObserver((list) => {
		for (const entry of list.getEntries()) 
		{
			reportWebVitals(entry);
		}
		});
		observer.observe({ entryTypes: ['measure'] });
	}
}
