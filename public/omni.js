
function open(){
  drop();

  let ws;
  try{
    ws=new WebSocket(
      "ws://"+cfg.ip+":8765/socket.io/?EIO=4&transport=websocket"
    );
  }catch(e){
    O.want=false;
    button();
    status("Browser could not open the board connection. Check local network permission.");
    return;
  }

  O.ws=ws;
  let handshaken=false;
  let connected=false;

  status("Connecting to board...");

  const timeout=setTimeout(()=>{
    if(O.ws!==ws||connected) return;

    status(
      "Connection timed out. The board was found, but the iPhone could not finish connecting. Check local network permission."
    );

    O.want=false;
    cfg.on=false;
    save();
    drop();
    button();
  },10000);

  ws.onmessage=e=>{
    if(O.ws!==ws) return;

    const f=String(e.data);

    if(f.startsWith("0{")){
      handshaken=true;
    }

    if(f.startsWith("40")){
      connected=true;
      clearTimeout(timeout);
    }

    frame(f);
  };

  ws.onerror=()=>{
    if(O.ws!==ws) return;

    clearTimeout(timeout);
    status(
      "WebSocket connection failed. The browser or network may be blocking access to the board."
    );
  };

  ws.onclose=()=>{
    clearTimeout(timeout);
    if(O.ws!==ws) return;

    O.ws=null;

    if(!O.want) return;

    if(!handshaken){
      status(
        "Could not establish the board connection. Check local network permission and Wi-Fi."
      );
    }

    again();
  };
}

function frame(f){
  if(!O.ws) return;

  clearTimeout(O.quiet);
  O.quiet=setTimeout(()=>{
    if(O.want) again();
  },O.silence+2000);

  if(f[0]==="0"){
    try{
      const h=JSON.parse(f.slice(1));
      O.silence=(h.pingInterval+h.pingTimeout)||45000;
    }catch(e){}
    return send("40");
  }

  if(f==="2") return send("3");
  if(f==="1"||f.startsWith("41")) return again();

  if(f.startsWith("44")){
    O.want=false;
    cfg.on=false;
    save();
    drop();
    button();
    return status("The board refused the connection.");
  }

  if(f.startsWith("40")){
    O.retry=0;
    emit("subscribe",{userId:0,deviceGuid:cfg.guid});
    command("info");
    command("Sensitivity",{level:"HIGH"});
    command("DartboardDimensions",{dimensions:DIMS});
    command("StartGame",{saveAllImages:false});
    return status("Connected. Throw when ready.");
  }

  if(!f.startsWith("42")) return;

  let ev,d;
  try{
    [ev,d]=JSON.parse(f.slice(2));
    if(typeof d==="string") d=JSON.parse(d);
  }catch(e){
    return;
  }

  if(ev==="device_not_connected"){
    O.want=false;
    cfg.on=false;
    save();
    drop();
    button();
    return status("The server did not recognise this board. Enter its GUID and connect again.");
  }

  if(ev==="device_disconnected"){
    return status("The board has gone offline.");
  }

  if(ev==="device_connected"){
    return status("Connected. Throw when ready.");
  }

  if(!d) return;

  if(d.responseType==="throw") dart(d);
  else if(d.responseType==="remove_darts") status("Pull your darts.");
  else if(d.responseType==="playerchange") pulled();
}
