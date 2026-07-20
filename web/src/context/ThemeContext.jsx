import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);
const CLAVE_STORAGE = 'gmao_tema';

// Uso: <ThemeProvider><App /></ThemeProvider> en main.jsx
export function ThemeProvider({ children }) {
  const [tema, setTema] = useState(() => {
    const guardado = localStorage.getItem(CLAVE_STORAGE);
    return guardado === 'claro' ? 'claro' : 'oscuro'; // 'oscuro' es el default actual
  });

  useEffect(() => {
    localStorage.setItem(CLAVE_STORAGE, tema);
    // Por si en algún momento quieres usar el selector CSS `.claro` en index.css
    document.documentElement.classList.toggle('claro', tema === 'claro');
  }, [tema]);

  function alternarTema() {
    setTema((prev) => (prev === 'oscuro' ? 'claro' : 'oscuro'));
  }

  return (
    <ThemeContext.Provider value={{ tema, esClaro: tema === 'claro', alternarTema }}>
      {children}
    </ThemeContext.Provider>
  );
}

// Uso dentro de cualquier página: const { tema, esClaro, alternarTema } = useTheme();
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de <ThemeProvider>');
  return ctx;
}