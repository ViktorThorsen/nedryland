import React, { useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';

// --- STYLES (Nedry Theme) ---
const styles: { [key: string]: CSSProperties } = {
    container: { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: '#000000', color: '#00ff00', fontFamily: '"VT323", monospace', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', overflowY: 'auto' },
    scanlines: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))', backgroundSize: '100% 4px, 3px 100%', pointerEvents: 'none', zIndex: 10 },
    terminalWindow: { border: '3px solid #00ff00', padding: '30px', backgroundColor: 'rgba(0, 20, 0, 0.9)', maxWidth: '500px', width: '90%', marginBottom: '20px', position: 'relative', zIndex: 20 },
    input: { backgroundColor: '#000000', border: '2px solid #00ff00', color: '#00ff00', fontFamily: 'inherit', fontSize: '1.5rem', padding: '10px', width: '100%', marginBottom: '15px', boxSizing: 'border-box' },
    button: { width: '100%', padding: '15px', backgroundColor: '#00ff00', color: '#000000', border: 'none', fontFamily: 'inherit', fontSize: '1.8rem', fontWeight: 'bold', cursor: 'pointer' },
    contactWindow: { border: '1px dashed #00ff00', padding: '20px', width: '90%', maxWidth: '500px', backgroundColor: 'rgba(0, 0, 0, 0.9)', position: 'relative', zIndex: 20 },
    systemReply: { marginTop: '15px', whiteSpace: 'pre-wrap', color: '#ffff00', fontStyle: 'italic', borderLeft: '2px solid #ffff00', paddingLeft: '10px' }
};

const MainPage: React.FC = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  
  // Contact state
  const [msg, setMsg] = useState("");
  const [reply, setReply] = useState("");
  const [hint, setHint] = useState("");
  const [nextHintStep, setNextHintStep] = useState(1);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    try {
        // OBS: Byt till din servers IP-adress!
        const res = await fetch("https://localhost:7001/login", { 
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        if (res.ok) {
            const data = await res.json();
            // Spara token så vi kan använda den på nästa sida
            sessionStorage.setItem("authToken", data.token);
            sessionStorage.setItem("role", data.role);
            
            // Logga in lyckades -> Skicka till Control Panel
            navigate("/control-panel");
        } else {
            // Här får hackern reda på om det var fel lösenord (401) eller fel användare (404)
            const errData = await res.json();
            setErrorMsg(errData.error || "ACCESS DENIED");
        }
    } catch { setErrorMsg("CONNECTION ERROR (Is Backend running?)"); }
  };

  const handleContact = async (e: React.FormEvent) => {
      e.preventDefault();
      if(!msg) return;
      try {
        // Anropar /contact som slumpa en användare från DB och tar bort siffrorna
        const res = await fetch("https://localhost:7001/contact", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: msg })
        });
        const data = await res.json();
        setReply(data.reply);
        setMsg("");
      } catch { setReply("SYSTEM ERROR: UNABLE TO REACH SYSOP"); }
  };

  // Funktionen som hämtar hint
const getHint = async (stepId: number) => {
    // Om vi är på MainPage (ej inloggad) skickar vi ingen token, backend sätter roll='all'
    // Om vi är på ControlPanel skickar vi token automatiskt via webbläsaren/session om vi vill,
    // men för detta enkla labb behövs ofta inte auth-headers om vi inte använder [Authorize] i backend.
    // Men för säkerhets skull skickar vi med token om den finns:
    const token = sessionStorage.getItem("authToken");
    
    const headers: any = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`https://localhost:7001/practicehelp/${stepId}`, { headers });
    
    if (res.ok) {
        const data = await res.json();
        if (hint !== ""){setHint(hint + "\n" + data.hint)}
        else {setHint(data.hint)}
        setNextHintStep(stepId + 1);
        console.log(nextHintStep)
    } else {
        alert("No hint available for this step.");
    }
};

  return (
    <div style={styles.container}>
      <div style={styles.scanlines}></div>

      {/* LOGIN FÖNSTER */}
      <div style={styles.terminalWindow}>
        <h1 style={{textAlign: 'center', borderBottom: '2px solid #00ff00', marginTop: 0}}>NEDRY SECURITY</h1>
        <p style={{color: 'red', textAlign: 'center', fontWeight: 'bold'}}>*** UNAUTHORIZED ACCESS PROHIBITED ***</p>
        
        <form onSubmit={handleLogin}>
            <label>USER ID:</label>
            <input style={styles.input} value={username} onChange={e => setUsername(e.target.value)} autoFocus autoComplete="off" />
            
            <label>ACCESS CODE:</label>
            <input style={styles.input} type="password" value={password} onChange={e => setPassword(e.target.value)} />
            
            <button style={styles.button} type="submit">EXECUTE LOGIN</button>
        </form>
        {errorMsg && <p style={{color: '#ff3333', textAlign: 'center', fontSize: '1.2rem', marginTop: '15px'}}>{errorMsg.toUpperCase()}</p>}
      </div>

      {/* CONTACT FÖNSTER (Här sker Recon/Spaning) */}
      <div style={styles.contactWindow}>
          <h3 style={{margin: 0, borderBottom: '1px solid #00ff00', paddingBottom: '5px'}}>CONTACT SYSOP</h3>
          <p style={{fontSize: '0.9rem', color: '#88ff88'}}>Use this channel for emergency contact.</p>
          
          <form onSubmit={handleContact} style={{display: 'flex', marginTop: '10px', gap: '10px'}}>
              <input style={{...styles.input, marginBottom: 0}} value={msg} onChange={e => setMsg(e.target.value)} placeholder="Message..." />
              <button style={{...styles.button, width: 'auto', fontSize: '1.2rem'}} type="submit">SEND</button>
          </form>
          
          {reply && <div style={styles.systemReply}>{reply}</div>}
      </div>
      {/* Lägg denna knapp någonstans, t.ex. längst ner i hörnet */}
<button 
    style={{position: 'fixed', bottom: 20, background: 'blue', color: 'white', border: 'none', borderRadius: '50%', width: 'auto', height: '50px', fontSize: '24px', cursor: 'pointer'}}
    onClick={() => getHint(nextHintStep)} // Hämta hint för steg 1
>NEED A HINT?
</button>
<p style={{width: "400px", whiteSpace: 'pre-wrap'}}>{hint}</p>
    </div>
  );
};

export default MainPage;