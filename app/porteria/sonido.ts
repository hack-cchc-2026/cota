// El sonido de la radio, hecho en el navegador: el pitido al soltar, un poco de estática y la
// voz pasada por un filtro de banda angosta. El audio de la voz llega del servidor; si no llega,
// habla el navegador.

let contexto: AudioContext | null = null;

/**
 * Abre o despierta el audio. En el teléfono solo se puede hacer al tocar la pantalla: se llama
 * al apretar el botón, así la respuesta que llega después ya puede sonar.
 */
export function despertarAudio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Clase = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Clase) return null;
  contexto ??= new Clase();
  if (contexto.state === "suspended") void contexto.resume();
  return contexto;
}

// Lo que está sonando ahora, para poder cortarlo si el portero vuelve a apretar.
let cortar: (() => void) | null = null;

/** Corta la respuesta que está sonando, si hay una. */
export function callar() {
  cortar?.();
  cortar = null;
}

const esperar = (ms: number) => new Promise((listo) => setTimeout(listo, ms));

/** El pitido corto de la radio al soltar el botón o al terminar de hablar. */
export async function pitido(agudo = true): Promise<void> {
  const ctx = despertarAudio();
  if (!ctx) return;
  const ahora = ctx.currentTime;
  const tonos = agudo ? [1400, 1050] : [1050];
  tonos.forEach((frecuencia, i) => {
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = frecuencia;
    const inicio = ahora + i * 0.09;
    vol.gain.setValueAtTime(0, inicio);
    vol.gain.linearRampToValueAtTime(0.07, inicio + 0.005);
    vol.gain.setValueAtTime(0.07, inicio + 0.075);
    vol.gain.linearRampToValueAtTime(0, inicio + 0.085);
    osc.connect(vol).connect(ctx.destination);
    osc.start(inicio);
    osc.stop(inicio + 0.09);
  });
  await esperar(tonos.length * 90 + 20);
}

function ruido(ctx: AudioContext, segundos: number): AudioBufferSourceNode {
  const muestras = Math.ceil(ctx.sampleRate * segundos);
  const buffer = ctx.createBuffer(1, muestras, ctx.sampleRate);
  const canal = buffer.getChannelData(0);
  for (let i = 0; i < muestras; i++) canal[i] = Math.random() * 2 - 1;
  const fuente = ctx.createBufferSource();
  fuente.buffer = buffer;
  return fuente;
}

/** Estática de radio por un rato, o de fondo mientras habla la voz. Devuelve cómo apagarla. */
export function estatica(volumen: number, segundos = 30): () => void {
  const ctx = despertarAudio();
  if (!ctx) return () => {};
  const fuente = ruido(ctx, segundos);
  const filtro = ctx.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.frequency.value = 2200;
  filtro.Q.value = 0.7;
  const vol = ctx.createGain();
  vol.gain.value = volumen;
  fuente.connect(filtro).connect(vol).connect(ctx.destination);
  fuente.start();
  return () => {
    vol.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    fuente.stop(ctx.currentTime + 0.15);
  };
}

/** Reproduce un MP3 como si saliera de una radio. Termina cuando termina de sonar. */
export async function sonarComoRadio(mp3: ArrayBuffer): Promise<boolean> {
  const ctx = despertarAudio();
  if (!ctx) return false;
  // Si el navegador no deja sonar el audio, que hable su propia voz en vez de quedarse mudo.
  if (ctx.state !== "running") await Promise.race([ctx.resume().catch(() => {}), esperar(400)]);
  if (ctx.state !== "running") return false;
  let buffer: AudioBuffer;
  try {
    buffer = await ctx.decodeAudioData(mp3.slice(0));
  } catch {
    return false;
  }
  const corte = estatica(0.12, 0.25);
  await esperar(180);
  corte();
  const fondo = estatica(0.018, buffer.duration + 1);

  const fuente = ctx.createBufferSource();
  fuente.buffer = buffer;
  const bajos = ctx.createBiquadFilter();
  bajos.type = "highpass";
  bajos.frequency.value = 350;
  const altos = ctx.createBiquadFilter();
  altos.type = "lowpass";
  altos.frequency.value = 3400;
  const saturacion = ctx.createWaveShaper();
  saturacion.curve = curvaDeSaturacion(8);
  const vol = ctx.createGain();
  vol.gain.value = 0.9;
  fuente.connect(bajos).connect(altos).connect(saturacion).connect(vol).connect(ctx.destination);
  await new Promise<void>((listo) => {
    fuente.onended = () => listo();
    cortar = () => {
      fuente.onended = null;
      fuente.stop();
      listo();
    };
    fuente.start();
    // Nunca queda esperando un final que no llega.
    setTimeout(listo, buffer.duration * 1000 + 1500);
  });
  cortar = null;
  fondo();
  await pitido(false);
  return true;
}

function curvaDeSaturacion(cantidad: number): Float32Array<ArrayBuffer> {
  const n = 1024;
  const curva = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curva[i] = ((1 + cantidad) * x) / (1 + cantidad * Math.abs(x));
  }
  return curva;
}

/** La voz del navegador, en español, cuando no hay audio del servidor. */
export async function hablarConElNavegador(texto: string): Promise<boolean> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const corte = estatica(0.1, 0.25);
  await esperar(180);
  corte();
  const voces = window.speechSynthesis.getVoices();
  const voz =
    voces.find((v) => v.lang === "es-CL") ??
    voces.find((v) => v.lang.startsWith("es-") && v.lang !== "es-ES") ??
    voces.find((v) => v.lang.startsWith("es"));
  const dicho = new SpeechSynthesisUtterance(texto);
  dicho.lang = voz?.lang ?? "es-CL";
  if (voz) dicho.voice = voz;
  dicho.rate = 1.05;
  await new Promise<void>((listo) => {
    dicho.onend = () => listo();
    dicho.onerror = () => listo();
    window.speechSynthesis.cancel();
    cortar = () => {
      window.speechSynthesis.cancel();
      listo();
    };
    window.speechSynthesis.speak(dicho);
    // Si no empezó a hablar, no va a hablar; y algunos navegadores no avisan el final.
    setTimeout(() => !window.speechSynthesis.speaking && !window.speechSynthesis.pending && listo(), 1500);
    setTimeout(listo, Math.min(3000 + texto.length * 70, 12000));
  });
  cortar = null;
  await pitido(false);
  return true;
}

/** Un formato de grabación que el navegador sepa hacer: webm en Chrome y Android, mp4 en iPhone. */
export function formatoDeGrabacion(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/aac"].find((tipo) => MediaRecorder.isTypeSupported(tipo));
}
