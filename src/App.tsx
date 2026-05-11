/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import InvestigationDashboard from './components/InvestigationDashboard';
import SplashPage from './components/SplashPage';
import { Toaster } from './components/ui/sonner';

export default function App() {
  const [started, setStarted] = useState(false);

  return (
    <div className="relative min-h-screen bg-[#0b0b0b]">
      <div className="scanline" />
      {started ? (
        <InvestigationDashboard />
      ) : (
        <SplashPage onStart={() => setStarted(true)} loading={false} />
      )}
      <Toaster theme="dark" position="top-right" richColors />
    </div>
  );
}
