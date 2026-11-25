// V3966_FACE: deterministic scene-driven facial acting.
export function facialExpression(emotion: string, frame: number, fps: number) {
  const key = emotion.toLowerCase();
  // left outer/inner brow, right inner/outer brow, eye, lid, mouth curve, tilt, width
  const presets: Record<string, number[]> = {
    neutral:[89,89,89,92,16,-8,171,0,17],
    curious:[80,91,87,96,18,-10,173,-4,16],
    sad:[99,82,82,99,12,-3,158,-5,15],
    angry:[80,101,101,80,10,3,160,3,15],
    fear:[94,77,77,94,23,-12,158,-3,13],
    shocked:[75,75,75,75,23,-13,168,0,17],
    hopeful:[86,82,82,86,17,-9,181,-2,18],
    happy:[85,85,85,85,13,-5,185,0,19],
    determined:[82,96,96,82,12,0,169,2,16],
  };
  const aliases: Record<string,string> = {curiosity:'curious', worried:'sad', guilty:'sad', sadness:'sad', concerned:'sad', anger:'angry', frustrated:'angry', afraid:'fear', fearful:'fear', surprised:'shocked', shock:'shocked', hope:'hopeful', excited:'happy', happiness:'happy', determination:'determined', serious:'determined', thinking:'curious'};
  const base=presets.neutral!; const target=presets[aliases[key] ?? key] ?? base;
  const x=Math.max(0,Math.min(1,frame/Math.max(1,fps*.22))); const blend=x*x*(3-2*x);
  const v=(i:number)=>base[i]!+(target[i]!-base[i]!)*blend;
  return {left: 'M150 '+v(0)+' Q165 '+(Math.min(v(0),v(1))-7)+' 180 '+v(1), right:'M220 '+v(2)+' Q235 '+(Math.min(v(2),v(3))-7)+' 250 '+v(3), eye:v(4),lid:v(5),mouth:'M184 168 Q200 '+v(6)+' 216 168',tilt:v(7),width:v(8)};
}
