'use client';

import { useEffect, useRef } from 'react';

/* Geremixed uit Studio Maaijen Etalage: components/silk-current
   Palette: obsidiaan zwart + warm koper silk + diep brons */
const PALETTE = {
  background: '#080605',
  shadow: '#090605',
  copper: '#c97d4c',
  blue: '#5a321b',
  speed: 0.45,
  scale: 1.15,
  twist: 2.35,
  spread: 2.05,
  fibers: 112,
  relief: 0.92,
  exposure: 0.85,
  phase: 2.4,
};

const rgb = (hex) => [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255);

const foldKeys = [
  [0, [0.80, 0.70, 0.59, 0.55, 0.66, 0.745, 0.795, 0.807, 0.807, 0.795, 0.78, 0.767, 0.752]],
  [4, [0.97, 0.85, 0.66, 0.52, 0.57, 0.65, 0.71, 0.71, 0.65, 0.58, 0.54, 0.56, 0.60]],
  [8, [1.06, 1.05, 1.02, 0.985, 0.94, 0.84, 0.67, 0.535, 0.59, 0.61, 0.60, 0.565, 0.51]],
  [12, [1.04, 1.02, 0.99, 0.95, 0.90, 0.83, 0.77, 0.83, 0.91, 0.94, 0.94, 0.91, 0.86]],
  [16, [0.97, 0.995, 0.989, 0.965, 0.915, 0.82, 0.715, 0.699, 0.735, 0.798, 0.808, 0.823, 0.838]],
  [20, [0.72, 0.67, 0.62, 0.55, 0.48, 0.46, 0.52, 0.65, 0.71, 0.73, 0.73, 0.71, 0.69]],
  [21.4666671, [0.80, 0.70, 0.59, 0.55, 0.66, 0.745, 0.795, 0.807, 0.807, 0.795, 0.78, 0.767, 0.752]],
];

function contourAt(seconds) {
  const period = 21.4666671;
  const t = ((seconds % period) + period) % period;
  const index = foldKeys.findIndex((key, i) => i < foldKeys.length - 1 && t < foldKeys[i + 1][0]);
  const a = foldKeys[index];
  const b = foldKeys[index + 1];
  const u = (t - a[0]) / (b[0] - a[0]);
  const previous = foldKeys[index > 0 ? index - 1 : foldKeys.length - 2];
  const next = foldKeys[index + 2 < foldKeys.length ? index + 2 : 1];
  const previousTime = index > 0 ? previous[0] : previous[0] - period;
  const nextTime = index + 2 < foldKeys.length ? next[0] : next[0] + period;
  const span = b[0] - a[0];
  return a[1].map((x, i) => {
    const m0 = ((b[1][i] - previous[1][i]) / (b[0] - previousTime)) * span;
    const m1 = ((next[1][i] - x) / (nextTime - a[0])) * span;
    return (
      (2 * u * u * u - 3 * u * u + 1) * x +
      (u * u * u - 2 * u * u + u) * m0 +
      (-2 * u * u * u + 3 * u * u) * b[1][i] +
      (u * u * u - u * u) * m1
    );
  });
}

const VERTEX_SOURCE = `
attribute vec2 position;
void main(){gl_Position=vec4(position,0,1);}
`;

const FRAGMENT_SOURCE = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 resolution;
uniform float time, scale, twist, spread, fibers, relief, exposure;
uniform float contour[13];
uniform vec3 background, shadow, copper, blue;
float hash(float x){return fract(sin(x*127.1)*43758.5453);}
float noise(float x){float i=floor(x),f=fract(x);return mix(hash(i),hash(i+1.0),f*f*(3.0-2.0*f));}
float bell(float x,float m,float w){return exp(-pow((x-m)/w,2.0));}
float boundary(float y){
 float q=clamp(y,0.0,.999999)*12.0;
 if(q<1.0){float f=q;return .5*((2.0*contour[0])+(-contour[0]+contour[1])*f+(2.0*contour[0]-5.0*contour[0]+4.0*contour[1]-contour[2])*f*f+(-contour[0]+3.0*contour[0]-3.0*contour[1]+contour[2])*f*f*f);}
 if(q<2.0){float f=q-1.0;return .5*((2.0*contour[1])+(-contour[0]+contour[2])*f+(2.0*contour[0]-5.0*contour[1]+4.0*contour[2]-contour[3])*f*f+(-contour[0]+3.0*contour[1]-3.0*contour[2]+contour[3])*f*f*f);}
 if(q<3.0){float f=q-2.0;return .5*((2.0*contour[2])+(-contour[1]+contour[3])*f+(2.0*contour[1]-5.0*contour[2]+4.0*contour[3]-contour[4])*f*f+(-contour[1]+3.0*contour[2]-3.0*contour[3]+contour[4])*f*f*f);}
 if(q<4.0){float f=q-3.0;return .5*((2.0*contour[3])+(-contour[2]+contour[4])*f+(2.0*contour[2]-5.0*contour[3]+4.0*contour[4]-contour[5])*f*f+(-contour[2]+3.0*contour[3]-3.0*contour[4]+contour[5])*f*f*f);}
 if(q<5.0){float f=q-4.0;return .5*((2.0*contour[4])+(-contour[3]+contour[5])*f+(2.0*contour[3]-5.0*contour[4]+4.0*contour[5]-contour[6])*f*f+(-contour[3]+3.0*contour[4]-3.0*contour[5]+contour[6])*f*f*f);}
 if(q<6.0){float f=q-5.0;return .5*((2.0*contour[5])+(-contour[4]+contour[6])*f+(2.0*contour[4]-5.0*contour[5]+4.0*contour[6]-contour[7])*f*f+(-contour[4]+3.0*contour[5]-3.0*contour[6]+contour[7])*f*f*f);}
 if(q<7.0){float f=q-6.0;return .5*((2.0*contour[6])+(-contour[5]+contour[7])*f+(2.0*contour[5]-5.0*contour[6]+4.0*contour[7]-contour[8])*f*f+(-contour[5]+3.0*contour[6]-3.0*contour[7]+contour[8])*f*f*f);}
 if(q<8.0){float f=q-7.0;return .5*((2.0*contour[7])+(-contour[6]+contour[8])*f+(2.0*contour[6]-5.0*contour[7]+4.0*contour[8]-contour[9])*f*f+(-contour[6]+3.0*contour[7]-3.0*contour[8]+contour[9])*f*f*f);}
 if(q<9.0){float f=q-8.0;return .5*((2.0*contour[8])+(-contour[7]+contour[9])*f+(2.0*contour[7]-5.0*contour[8]+4.0*contour[9]-contour[10])*f*f+(-contour[7]+3.0*contour[8]-3.0*contour[9]+contour[10])*f*f*f);}
 if(q<10.0){float f=q-9.0;return .5*((2.0*contour[9])+(-contour[8]+contour[10])*f+(2.0*contour[8]-5.0*contour[9]+4.0*contour[10]-contour[11])*f*f+(-contour[8]+3.0*contour[9]-3.0*contour[10]+contour[11])*f*f*f);}
 if(q<11.0){float f=q-10.0;return .5*((2.0*contour[10])+(-contour[9]+contour[11])*f+(2.0*contour[9]-5.0*contour[10]+4.0*contour[11]-contour[12])*f*f+(-contour[9]+3.0*contour[10]-3.0*contour[11]+contour[12])*f*f*f);}
 float f=q-11.0;return .5*((2.0*contour[11])+(-contour[10]+contour[12])*f+(2.0*contour[10]-5.0*contour[11]+4.0*contour[12]-contour[12])*f*f+(-contour[10]+3.0*contour[11]-3.0*contour[12]+contour[12])*f*f*f);
}
void main(){
 vec2 p=(gl_FragCoord.xy-resolution*.5)/resolution.y/scale;
 p=vec2(p.x/.7631579+.5,.5-p.y);
 float seconds=mod(time,21.466667), t=seconds*.293;
 float opened=smoothstep(3.0,8.0,seconds)*(1.0-smoothstep(11.0,15.0,seconds));
 float returned=smoothstep(11.0,16.0,seconds)*(1.0-smoothstep(19.0,21.466667,seconds));
 float edge=boundary(p.y)+(spread-1.9)*.08;
 float outerD=edge-p.x;
 float ridge=edge-returned*.18*bell(p.y,.72,.25);
 float d=(ridge-p.x)*spread/1.9;
 float coverage=1.0-smoothstep(-.001,.002,-outerD);
 vec3 col=shadow;
 float rootX=mix(.35,.04,opened);rootX=mix(rootX,.63,returned);
 float rootY=mix(.39,.33,opened);rootY=mix(rootY,.64,returned);
 vec2 q=vec2(p.x-rootX,(p.y-rootY)*1.31);
 q.y+=.06*sin(d*4.0)*(1.0-opened)+.026*sin(p.x*6.0+t)*(twist/2.6);
 float angle=atan(q.y,q.x);
 float radius=length(q);
 float fiber=angle*fibers*.38+radius*twist*3.0;
 float ridgeFlow=d*fibers*1.05+.48*sin(p.y*9.0+t*.5);
 fiber=mix(fiber,ridgeFlow,exp(-max(0.0,d)*16.0));
 fiber+=.45*sin(radius*12.0+angle*9.0)+.19*sin(radius*33.0+angle*27.0);
 float aa=max(fwidth(fiber),.03);
 float stripe=exp(-pow(abs(fract(fiber)-.5)/max(.14,aa*.70),2.0));
 stripe=mix(stripe,.22,smoothstep(.35,1.2,aa));
 float random=noise(floor(fiber)*1.7);
 float warm=clamp((.72-p.x)*1.6,0.0,1.0);
 warm=max(warm,(1.0-smoothstep(.13,.31,p.y))*.65);
 warm*=exp(-3.4*bell(p.x,.42,.26)*bell(p.y,.45,.28));
 col=mix(col,copper*.52,clamp(warm,0.0,1.0));
 float rim=bell(d,.045,.075);
 col=mix(col,blue*vec3(1.1,0.9,0.75),rim*.65);
 col+=copper*bell(d,.025,.018)*.24;
 vec3 thread=mix(copper*.82,blue*.72,1.0-warm);
 float strandLight=(.04+.42*warm+rim*.18)*relief*smoothstep(.02,.18,radius);
 col+=thread*(stripe-.12)*strandLight*(.25+.75*random);
 col*=1.0+(noise(angle*29.0+radius*4.0)-.5)*.25*relief;
 float sheen=bell(d,.095,.07);
 col+=copper*sheen*.14;
 gl_FragColor=vec4(mix(background,clamp(col*exposure,0.0,1.0),coverage),1.0);
}
`;

export default function SilkBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let gl;
    let program;
    let buffer;
    const shaders = [];
    let raf = 0;
    let last = 0;
    let time = 0;
    let destroyed = false;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
      if (!gl || !gl.getExtension('OES_standard_derivatives')) return;

      const compile = (type, src) => {
        const shader = gl.createShader(type);
        shaders.push(shader);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('Shader compile failed');
        return shader;
      };

      program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SOURCE));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SOURCE));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Shader link failed');

      gl.useProgram(program);
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      const pos = gl.getAttribLocation(program, 'position');
      gl.enableVertexAttribArray(pos);
      gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

      const u = {
        resolution: gl.getUniformLocation(program, 'resolution'),
        time: gl.getUniformLocation(program, 'time'),
        contour: gl.getUniformLocation(program, 'contour[0]'),
        scale: gl.getUniformLocation(program, 'scale'),
        twist: gl.getUniformLocation(program, 'twist'),
        spread: gl.getUniformLocation(program, 'spread'),
        fibers: gl.getUniformLocation(program, 'fibers'),
        relief: gl.getUniformLocation(program, 'relief'),
        exposure: gl.getUniformLocation(program, 'exposure'),
        background: gl.getUniformLocation(program, 'background'),
        shadow: gl.getUniformLocation(program, 'shadow'),
        copper: gl.getUniformLocation(program, 'copper'),
        blue: gl.getUniformLocation(program, 'blue'),
      };

      const draw = () => {
        if (destroyed || !program) return;
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
        const w = Math.max(1, Math.round(rect.width * dpr));
        const h = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.uniform2f(u.resolution, w, h);
        gl.uniform1f(u.time, time + PALETTE.phase);
        gl.uniform1fv(u.contour, contourAt(time + PALETTE.phase));
        gl.uniform1f(u.scale, PALETTE.scale);
        gl.uniform1f(u.twist, PALETTE.twist);
        gl.uniform1f(u.spread, PALETTE.spread);
        gl.uniform1f(u.fibers, PALETTE.fibers);
        gl.uniform1f(u.relief, PALETTE.relief);
        gl.uniform1f(u.exposure, PALETTE.exposure);
        gl.uniform3fv(u.background, rgb(PALETTE.background));
        gl.uniform3fv(u.shadow, rgb(PALETTE.shadow));
        gl.uniform3fv(u.copper, rgb(PALETTE.copper));
        gl.uniform3fv(u.blue, rgb(PALETTE.blue));
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };

      const tick = (now) => {
        if (destroyed) return;
        const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
        last = now;
        time += dt * PALETTE.speed;
        draw();
        if (!motion.matches && !document.hidden) {
          raf = requestAnimationFrame(tick);
        }
      };

      const onResize = () => draw();
      const onVisibility = () => {
        cancelAnimationFrame(raf);
        last = 0;
        if (!document.hidden && !motion.matches) raf = requestAnimationFrame(tick);
      };

      draw();
      if (!motion.matches) raf = requestAnimationFrame(tick);
      window.addEventListener('resize', onResize, { passive: true });
      document.addEventListener('visibilitychange', onVisibility);

      return () => {
        destroyed = true;
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVisibility);
        shaders.forEach((s) => gl.deleteShader(s));
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
      };
    } catch {
      return undefined;
    }
  }, []);

  return (
    <div className="susan-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
