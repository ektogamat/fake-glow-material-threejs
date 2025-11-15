/**
 * FakeGlow material by Anderson Mancini - Fec 2024.
 */
import { AdditiveBlending, Blending, Color, DoubleSide, ShaderMaterial, Side, Uniform } from 'three';

export type FakeGlowMaterialProps = {
    /**
     * The falloff factor for the glow effect.
     * @default 0.1
     */
    falloff: number;

    /**
     * The internal radius for the glow effect.
     * @default 6.0
     */
    glowInternalRadius: number;

    /**
     * The color of the glow effect.
     * @default new THREE.Color('#00d5ff')
     */
    glowColor: Color;

    /**
     * The sharpness of the glow effect.
     * @default 0.5
     */
    glowSharpness: number;

    /**
     * The opacity of the hologram.
     * @default 1.0
     */
    opacity: number;

    /**
     * The rendering side. Use `THREE.FrontSide`, `THREE.BackSide`, or `THREE.DoubleSide`.
     * @default THREE.DoubleSide
     */
    side: Side;

    /**
     * Enable or disable depth testing.
     * @default false
     */
    depthTest: boolean;

    /**
     * Blending mode.
     * @default THREE.AdditiveBlending
     */
    blendMode: Blending;
};

export class FakeGlowMaterial extends ShaderMaterial {
    /**
     * Material current color
     */
    protected color: Color;

    /**
     * Material parameters with default values
     */
    private parameters: FakeGlowMaterialProps = {
        falloff: 1.0,
        glowInternalRadius: 6.0,
        glowColor: new Color('#00d5ff'),
        glowSharpness: 0.5,
        opacity: 1.0,
        side: DoubleSide,
        depthTest: false,
        blendMode: AdditiveBlending,
    };

    /**
     * Constructor
     */
    constructor(props?: Partial<FakeGlowMaterialProps>) {
        super();

        // Merge default parameters with optional props
        this.parameters = {
            ...this.parameters,
            ...(props ?? {}),
        };

        this.vertexShader =
            /*GLSL */
            `
      varying vec3 vPosition;
      varying vec3 vNormal;

      void main() {
        vec4 modelPosition = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * modelPosition;
        vec4 modelNormal = modelMatrix * vec4(normal, 0.0);
        vPosition = modelPosition.xyz;
        vNormal = modelNormal.xyz;

      }
    `;

        this.fragmentShader =
            /*GLSL */
            `
      uniform vec3 glowColor;
      uniform float falloffAmount;
      uniform float glowSharpness;
      uniform float glowInternalRadius;
      uniform float opacity;

      varying vec3 vPosition;
      varying vec3 vNormal;

      void main()
      {
        // Normal
        vec3 normal = normalize(vNormal);
        if(!gl_FrontFacing)
            normal *= - 1.0;
        vec3 viewDirection = normalize(cameraPosition - vPosition);
        float fresnel = dot(viewDirection, normal);
        fresnel = pow(fresnel, glowInternalRadius + 0.1);
        float falloff = smoothstep(0., falloffAmount, fresnel);
        float fakeGlow = fresnel;
        fakeGlow += fresnel * glowSharpness;
        fakeGlow *= falloff;
        gl_FragColor = vec4(clamp(glowColor * fresnel, 0., 1.0), clamp(fakeGlow, 0., opacity));

        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      } 
      `;

        // Set default values or modify existing properties if needed
        this.uniforms = {
            opacity: new Uniform(this.parameters.opacity),
            glowInternalRadius: new Uniform(this.parameters.glowInternalRadius),
            glowSharpness: new Uniform(this.parameters.glowSharpness),
            falloff: new Uniform(this.parameters.falloff),
            glowColor: new Uniform(this.parameters.glowColor),
        };

        // this.setValues(this.parameters);
        this.depthTest = this.parameters.depthTest;
        this.blending = this.parameters.blendMode;
        this.transparent = true;
        this.side = this.parameters.side;
        this.color = this.parameters.glowColor;
    }
}
