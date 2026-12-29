import { BrowserRouter } from 'react-router-dom';
import { SiteRouter } from './router';
import { SiteLayout } from '../components/layout/SiteLayout';

export function App() {
  return (
    <BrowserRouter>
      <SiteLayout>
        <SiteRouter />
      </SiteLayout>
    </BrowserRouter>
  );
}
