import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainPage from './MainPage';
import ControlPanel from './ControlPanel';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Startsidan: Inloggning + Contact Leak */}
        <Route path="/" element={<MainPage />} />
        
        {/* Insidan: Control Panel (Skyddad) */}
        <Route path="/control-panel" element={<ControlPanel />} />
        
        {/* Om man skriver fel adress -> Gå till start */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
