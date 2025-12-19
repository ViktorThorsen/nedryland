import React, { useState, useEffect, useRef, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';

// Datatyp för meddelanden
interface MessageData {
    message: string;
    author: string;
}

const styles: { [key: string]: CSSProperties } = {
    container: { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: '#001100', color: '#00ff00', fontFamily: '"VT323", monospace', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px', boxSizing: 'border-box' },
    header: { width: '100%', maxWidth: '800px', borderBottom: '2px solid #00ff00', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
    content: { border: '1px solid #00ff00', padding: '20px', width: '100%', maxWidth: '800px', backgroundColor: 'rgba(0,0,0,0.8)', flex: 1, overflowY: 'auto' },
    button: { padding: '10px 20px', backgroundColor: '#00ff00', color: '#000000', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontFamily: 'inherit', fontSize: '1.2rem' },
    
    // Knappar
    dangerButton: { padding: '10px 20px', backgroundColor: '#ff0000', color: '#ffffff', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontFamily: 'inherit', fontSize: '1.2rem', marginRight: '10px' },
    simButton: { padding: '10px 20px', backgroundColor: '#ffaa00', color: '#000000', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontFamily: 'inherit', fontSize: '1.2rem', marginRight: '10px' },

    input: { backgroundColor: '#000000', border: '1px solid #00ff00', color: '#00ff00', padding: '10px', width: '100%', fontFamily: 'inherit', fontSize: '1.2rem', marginBottom: '10px', boxSizing: 'border-box' },
    msgBox: { border: '1px dashed #00ff00', padding: '15px', margin: '10px 0', backgroundColor: '#002200' }
};

const ControlPanel: React.FC = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [reqMsg, setReqMsg] = useState("");
  const [messages, setMessages] = useState<MessageData[]>([]);

  // För simulering
  const ghostRef = useRef<HTMLDivElement>(null); 
  const [isSimulating, setIsSimulating] = useState(false);

  const storedToken = sessionStorage.getItem("authToken");
  const storedRole = sessionStorage.getItem("role");
  
  const [hint, setHint] = useState("");
  const [nextHintStep, setNextHintStep] = useState(3);

  // 1. Hämta meddelanden
  const GetMessages = () => {
    if (!storedToken) return;
    
    fetch("https://localhost:7001/messages", {
        headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${storedToken}`
        }
    })
    .then((r) => r.json())
    .then(setMessages)
    .catch(console.error);
  };

  useEffect(() => {
    if (!storedToken) {
      navigate("/");
    } else {
      setToken(storedToken);
      setRole(storedRole);
      GetMessages(); 
    }
  }, [navigate, storedToken, storedRole]);

  const handleLogout = () => {
    sessionStorage.clear();
    navigate("/");
  };

  const clearLogs = async () => {
    if (!storedToken) return;
    if (!confirm("WARNING: System Purge initiated. Delete all your logs?")) return;

    try {
        const res = await fetch("https://localhost:7001/messages", {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${storedToken}` }
        });
        if (res.ok) {
            alert("System Logs Purged.");
            GetMessages();
        } else {
            alert("Error: Access Denied.");
        }
    } catch (error) { console.error(error); }
  };

  const sendOverride = async () => {
    if(!storedToken) return;

    // --- HÄR ÄR SÄKERHETSKOLLEN ---
    const check = validatePayload(reqMsg);
    if (!check.valid) {
        alert(check.error); // Visa varför vi stoppade dem
        return; // Avbryt, skicka inget till servern
    }

    // Om koden är godkänd, fortsätt som vanligt...
    await fetch("https://localhost:7001/messages", { 
        method: "POST", 
        headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${storedToken}`
        },
        body: JSON.stringify({ message: reqMsg })
    });
    
    setReqMsg("");
    GetMessages();
  };

  // --- HÄR ÄR SIMULATIONEN ---
  // --- HÄR ÄR DEN NYA SÄKRA SIMULATIONEN ---
  const simulateAdminVisit = async () => {
      if (!storedToken) return;
      setIsSimulating(true);
      
      try {
          // 1. Spara din nuvarande Sysop-token
          const myOriginalToken = sessionStorage.getItem("authToken");

          // 2. Be Backend om en Admin-token (utan att avslöja lösenordet!)
          // Vi skickar med VÅR token i headern för att bevisa att vi är Sysop.
          const loginRes = await fetch("https://localhost:7001/simulate-admin-token", {
              method: "POST",
              headers: { 
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${storedToken}` // <-- Sysop-legitimation
              }
          });

          if (!loginRes.ok) {
              alert("Simulation failed: Server denied request.");
              setIsSimulating(false);
              return;
          }

          const loginData = await loginRes.json();
          const adminToken = loginData.token;

          // 3. BYT TOKEN i sessionStorage tillfälligt
          // Nu tror webbläsaren att vi är Admin
          sessionStorage.setItem("authToken", adminToken);

          // 4. Hämta meddelanden SOM Admin (med den nya token)
          const msgRes = await fetch("https://localhost:7001/messages", {
            headers: { "Authorization": `Bearer ${adminToken}` }
          });
          const adminMessages: MessageData[] = await msgRes.json();

          // 5. Rendera HTML i den osynliga rutan (Triggar XSS!)
          if (ghostRef.current) {
              ghostRef.current.innerHTML = adminMessages.map(m => m.message).join('');
          }

          // 6. Återställ till Sysop efter 1 sekund
          setTimeout(() => {
              if (myOriginalToken) {
                  sessionStorage.setItem("authToken", myOriginalToken);
              }
              if (ghostRef.current) ghostRef.current.innerHTML = ""; 
              
              setIsSimulating(false);
              alert("Simulation Complete: Admin visited the logs.");
              GetMessages(); // Uppdatera listan för att se om vi fångade något!
          }, 1000);

      } catch (err) {
          console.error("Simulation error", err);
          setIsSimulating(false);
      }
  };

  const validatePayload = (payload: string): { valid: boolean; error?: string } => {
    // Ta bort mellanslag i början/slutet och gör till gemener
    const lower = payload.toLowerCase();

    // --- 1. BLOCKERA LOOPAR & KRASCHAR (Samma som förut) ---
    if (lower.includes("while(") || lower.includes("while (") || 
        lower.includes("for(") || lower.includes("for (") ||
        lower.includes("do {") || lower.includes("do{")) {
        return { valid: false, error: "⛔ SAFETY BLOCK: Loops are disabled to prevent browser crashes." };
    }

    // --- 2. BLOCKERA OMLADDNINGAR & OMDIRIGERINGAR (Samma som förut) ---
    if (lower.includes("location.reload") || lower.includes("history.go") || 
        lower.includes("location.replace") || lower.includes("window.location") || 
        lower.includes("document.location")) {
        return { valid: false, error: "⛔ SAFETY BLOCK: Page reloads/redirects are disabled." };
    }

    // --- 3. BLOCKERA TIMERS (Samma som förut) ---
    if (lower.includes("setinterval")) {
        return { valid: false, error: "⛔ SAFETY BLOCK: Infinite timers (setInterval) are disabled." };
    }

    // --- 4. NYTT: BLOCKERA LÄNKAR & POPUPS (Håller användaren kvar) --- //
    
    // Stoppar <a href="google.com">
    if (lower.includes("<a ") || lower.includes("href=")) { 
        return { valid: false, error: "⛔ SAFETY BLOCK: External links (<a> tags) are disabled." };
    }

    // Stoppar window.open('http://...')
    if (lower.includes("window.open")) { 
        return { valid: false, error: "⛔ SAFETY BLOCK: Opening new windows/tabs is disabled." };
    }

    // Stoppar iframes (som laddar andra sidor inuti din)
    if (lower.includes("<iframe")) { 
        return { valid: false, error: "⛔ SAFETY BLOCK: iFrames are disabled." };
    }

    // Om vi kom hit är koden "säker" nog för labben!
    return { valid: true };
};

  // Hints
  const getHint = async (stepId: number) => {
    const token = sessionStorage.getItem("authToken");
    const headers: any = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`https://localhost:7001/practicehelp/${stepId}`, { headers });
    
    if (res.ok) {
        const data = await res.json();
        if (hint !== "") setHint(hint + "\n" + data.hint);
        else setHint(data.hint);
        setNextHintStep(stepId + 1);
    } else {
        alert("No hint available for this step.");
    }
  };

  if (!token) return null;

  return (
    <div style={styles.container}>
        <div style={styles.header}>
            <h1 style={{margin: 0}}>JP SYSTEM CONTROL</h1>
            <div>
                <span style={{marginRight: '15px'}}>USER: {role?.toUpperCase()}</span>
                
                {/* Knapparna */}
                <button style={styles.dangerButton} onClick={clearLogs}>PURGE LOGS</button>
                {role === 'sysop' && (
                    <button style={styles.simButton} onClick={simulateAdminVisit} disabled={isSimulating}>
                        {isSimulating ? "RUNNING..." : "SIMULATE ADMIN"}
                    </button>
                )}
                
                <button style={styles.button} onClick={handleLogout}>LOGOUT</button>
            </div>
        </div>

        <div style={styles.content}>
            {role === 'sysop' ? (
                <div>
                    <h2 style={{color: 'orange', marginTop: 0}}>⚠ CRITICAL FAILURE DETECTED</h2>
                    <p>Main power grid: OFFLINE</p>
                    <hr style={{borderColor: '#00ff00', margin: '20px 0'}}/>
                    
                    <h3>SEND MESSAGE TO ADMIN: </h3>
                    <textarea 
                        style={{...styles.input, height: '120px', color: 'yellow'}} 
                        value={reqMsg} onChange={e => setReqMsg(e.target.value)} 
                        placeholder="..."
                    />
                    <button style={styles.button} onClick={sendOverride}>SEND</button>

                    <h3 style={{marginTop: '30px', borderTop: '1px solid #00ff00', paddingTop: '10px'}}>LIVE SYSTEM LOGS:</h3>
                    {messages.map((m, i) => (
                        <div key={i} style={styles.msgBox}>
                            <div style={{color: '#00ff00', fontWeight: 'bold', marginBottom: '5px'}}>
                                FROM: {m.author.toUpperCase()}
                            </div>
                            <div>{m.message}</div> 
                        </div>
                    ))}
                </div>
            ) : (
                // NEDRY VIEW
                <div>
                    <h2 style={{color: '#00ffff', marginTop: 0}}>ADMINISTRATIVE ALERTS</h2>
                    <p>Security Level: GOD MODE</p>
                    <hr style={{borderColor: '#00ff00', margin: '20px 0'}}/>
                    <h3>INCOMING REQUESTS:</h3>
                    {messages.length === 0 ? <p>No pending messages.</p> : (
                        messages.map((m, i) => (
                            <div key={i} style={styles.msgBox}>
                                <div style={{color: '#00ff00', fontWeight: 'bold', marginBottom: '5px'}}>
                                    FROM: {m.author.toUpperCase()}
                                </div>
                                <div dangerouslySetInnerHTML={{ __html: m.message }} />
                            </div>
                        ))
                    )}
                </div>
            )}
            
            <p style={{width: "400px", whiteSpace: 'pre-wrap'}}>{hint}</p>
        </div>

        <button 
            style={{position: 'fixed', bottom: 30, background: 'blue', color: 'white', border: 'none', borderRadius: '50%', width: 'auto', height: '50px', fontSize: '24px', cursor: 'pointer'}}
            onClick={() => getHint(nextHintStep)}
        >NEED A HINT?
        </button>

        {/* DENNA DIV ÄR OSYNLIG - HÄR KÖRS SIMULERINGEN AV ATTACKEN */}
        <div ref={ghostRef} style={{display: 'none'}}></div>
    </div>
  );
};

export default ControlPanel;