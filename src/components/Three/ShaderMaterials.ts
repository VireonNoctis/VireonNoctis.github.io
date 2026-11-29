import * as THREE from "three";

export function createCoreMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2() }
    },
    vertexShader: `
      uniform float uTime;
      uniform vec2 uPointer;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec3 vObjectPosition;

      void main() {
        vec3 transformed = position;
        float pulse = sin(position.y * 8.0 + uTime * 0.32) * 0.006;
        transformed += normal * pulse;
        transformed.x += uPointer.x * normal.x * 0.008;
        transformed.y += uPointer.y * normal.y * 0.008;

        vec4 viewPosition = modelViewMatrix * vec4(transformed, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewPosition = -viewPosition.xyz;
        vObjectPosition = position;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying vec3 vObjectPosition;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDirection = normalize(vViewPosition);
        float fresnel = pow(1.0 - max(dot(normal, viewDirection), 0.0), 2.45);
        float contour = smoothstep(0.56, 0.98, sin(vObjectPosition.y * 15.0 + vObjectPosition.x * 4.0 + uTime * 0.12) * 0.5 + 0.5);
        float grain = hash(floor(vObjectPosition * 170.0)) * 0.035;
        float light = max(dot(normal, normalize(vec3(-0.45, 0.72, 1.0))), 0.0);

        vec3 base = vec3(0.045, 0.048, 0.052) + vec3(light * 0.12);
        vec3 silver = vec3(0.68, 0.72, 0.77) * fresnel * 0.72;
        vec3 detail = vec3(0.28, 0.30, 0.33) * contour * 0.17;
        gl_FragColor = vec4(base + silver + detail + grain, 1.0);
      }
    `,
    depthWrite: true,
    transparent: false
  });
}
