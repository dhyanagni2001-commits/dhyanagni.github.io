varying vec2 vUv;
varying float vAlpha;

uniform sampler2D uTexture;
uniform float uOpacity;

void main() {
    vec4 textureColor = texture2D(uTexture, vUv);
    float alpha = vAlpha * textureColor.a * uOpacity;

    // Recolour the baked note art to the site accent (#31B8DD), keeping its
    // shading from the texture's lightness.
    float lightness = dot(textureColor.rgb, vec3(0.299, 0.587, 0.114));
    vec3 accent = vec3(0.19, 0.72, 0.87);
    gl_FragColor = vec4(accent * (0.6 + 0.6 * lightness), alpha);
}

