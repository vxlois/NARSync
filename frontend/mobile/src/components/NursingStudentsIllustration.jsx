import { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Svg } from 'react-native-svg'

const SKIN = '#dccdff'
const SKIN_SHADE = '#c7b2f7'
const HAIR = '#111111'
const UNIFORM = '#ffffff'
const VIOLET = '#6d4aff'
const VIOLET_DEEP = '#4c358f'
const VIOLET_DARK = '#241747'

export default function NursingStudentsIllustration() {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 560 500"
      accessibilityLabel="Illustration of three nursing students in white uniforms"
    >
      <Defs>
        <LinearGradient id="narsync-illustration-glow" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={VIOLET} stopOpacity="0.42" />
          <Stop offset="1" stopColor={VIOLET} stopOpacity="0" />
        </LinearGradient>
      </Defs>

      {/* Backdrop */}
      <Circle cx="280" cy="238" r="196" fill="url(#narsync-illustration-glow)" />
      <Circle
        cx="280"
        cy="238"
        r="196"
        fill="none"
        stroke="rgba(255, 255, 255, 0.14)"
        strokeWidth="1.5"
      />
      <Circle
        cx="466"
        cy="96"
        r="42"
        fill="none"
        stroke="rgba(255, 255, 255, 0.16)"
        strokeWidth="1.5"
      />
      <Circle cx="78" cy="122" r="7" fill="rgba(255, 255, 255, 0.2)" />
      <Circle cx="506" cy="286" r="5" fill="rgba(255, 255, 255, 0.26)" />
      <Circle cx="62" cy="380" r="4" fill="rgba(255, 255, 255, 0.18)" />

      {/* Floating medical accents */}
      <G opacity="0.6">
        <Path
          d="M74 92c0-8-12-10-12-2 0 8 12 16 12 16s12-8 12-16c0-8-12-6-12 2Z"
          fill="rgba(255, 255, 255, 0.12)"
          stroke="rgba(255, 255, 255, 0.5)"
          strokeWidth="2"
        />
        <G stroke={SKIN_SHADE} strokeWidth="3" strokeLinecap="round" fill="none">
          <Path d="M36 328h20l9-18 11 38 9-20h21" />
        </G>
        <G transform="translate(490 66)">
          <Circle r="21" fill="rgba(255, 255, 255, 0.08)" />
          <Path
            d="M0-10v20M-10 0h20"
            stroke="rgba(255, 255, 255, 0.55)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </G>
        <Path
          d="M505 202v12M499 208h12"
          stroke="rgba(255, 255, 255, 0.4)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </G>

      {/* Ground shadow */}
      <Ellipse cx="282" cy="444" rx="208" ry="16" fill="rgba(0, 0, 0, 0.22)" />

      {/* Left student */}
      <G>
        <Rect x="107" y="338" width="27" height="92" rx="13" fill={VIOLET_DARK} />
        <Rect x="139" y="338" width="27" height="92" rx="13" fill={VIOLET_DARK} />
        <Ellipse cx="116" cy="432" rx="25" ry="9" fill={UNIFORM} />
        <Ellipse cx="154" cy="432" rx="25" ry="9" fill={UNIFORM} />

        <Path
          d="M84 246c0-24 20-36 51-39 31 3 51 15 51 39l4 96c0 13-24 19-55 19s-55-6-55-19Z"
          fill={UNIFORM}
        />
        <Path d="M118 211l17 39 17-39Z" fill={VIOLET_DEEP} />
        <Path
          d="M84 338c17 9 36 13 51 13s34-4 51-13"
          fill="none"
          stroke="#e9e2ff"
          strokeWidth="3"
        />
        <Rect
          x="152"
          y="284"
          width="25"
          height="31"
          rx="5"
          fill="none"
          stroke={SKIN_SHADE}
          strokeWidth="2.5"
        />

        <Path
          d="M88 248c-12 31-14 57-4 78"
          fill="none"
          stroke={SKIN}
          strokeWidth="19"
          strokeLinecap="round"
        />
        <Path
          d="M182 248c12 31 10 55-3 70"
          fill="none"
          stroke={SKIN}
          strokeWidth="19"
          strokeLinecap="round"
        />

        <Rect x="148" y="285" width="55" height="73" rx="9" fill={HAIR} />
        <Rect x="157" y="296" width="37" height="51" rx="5" fill={UNIFORM} />
        <Path
          d="M164 308h23M164 320h23M164 332h15"
          stroke={VIOLET}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <Rect x="164" y="279" width="23" height="12" rx="4" fill={SKIN_SHADE} />
        <Circle cx="85" cy="330" r="10" fill={SKIN} />
        <Circle cx="178" cy="321" r="10" fill={SKIN} />

        <Circle cx="97" cy="172" r="7" fill={SKIN} />
        <Circle cx="173" cy="172" r="7" fill={SKIN} />
        <Circle cx="135" cy="170" r="39" fill={SKIN} />
        <Path
          d="M96 174c-4-44 14-50 39-50s43 6 39 50c-6-26-16-32-39-32s-33 6-39 32Z"
          fill={HAIR}
        />
        <Circle cx="123" cy="168" r="2.6" fill={HAIR} />
        <Circle cx="147" cy="168" r="2.6" fill={HAIR} />
        <Path
          d="M126 184c5 5 13 5 18 0"
          fill="none"
          stroke={HAIR}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <Path
          d="M116 210c-8 30-10 58 6 70 16 12 32-2 30-20"
          fill="none"
          stroke={HAIR}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <Circle cx="152" cy="258" r="7" fill={HAIR} />

        <Path
          d="M108 139c8-13 46-13 54 0l-2 10c-10-8-40-8-50 0Z"
          fill={UNIFORM}
        />
        <Path d="M132.5 131h5v13h-5zM128.5 135h13v5h-13z" fill={VIOLET} />
      </G>

      {/* Center student */}
      <G>
        <Rect x="253" y="342" width="26" height="94" rx="13" fill={VIOLET_DARK} />
        <Rect x="284" y="342" width="26" height="94" rx="13" fill={VIOLET_DARK} />
        <Ellipse cx="263" cy="438" rx="25" ry="9" fill={UNIFORM} />
        <Ellipse cx="301" cy="438" rx="25" ry="9" fill={UNIFORM} />

        <Path
          d="M229 244c0-28 21-40 51-43 30 3 51 15 51 43l5 102c0 13-24 19-56 19s-56-6-56-19Z"
          fill={UNIFORM}
        />
        <Path d="M262 202l18 44 18-44Z" fill={VIOLET_DEEP} />
        <Path
          d="M229 344c18 9 37 13 51 13s33-4 51-13"
          fill="none"
          stroke="#e9e2ff"
          strokeWidth="3"
        />
        <Path
          d="M233 246c-18 40-8 70 13 82"
          fill="none"
          stroke={SKIN}
          strokeWidth="19"
          strokeLinecap="round"
        />
        <Path
          d="M327 246c18 40 8 70-13 82"
          fill="none"
          stroke={SKIN}
          strokeWidth="19"
          strokeLinecap="round"
        />

        <Rect x="237" y="296" width="86" height="66" rx="10" fill={HAIR} />
        <Rect x="246" y="306" width="68" height="48" rx="6" fill={UNIFORM} />
        <Path
          d="M254 318h24M254 329h16"
          stroke={VIOLET}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <Path
          d="M254 341h8l4-6 5 12 4-6h23"
          fill="none"
          stroke={VIOLET_DEEP}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect x="267" y="289" width="26" height="13" rx="4" fill={SKIN_SHADE} />
        <Circle cx="247" cy="329" r="10" fill={SKIN} />
        <Circle cx="313" cy="329" r="10" fill={SKIN} />

        <Circle cx="238" cy="157" r="7" fill={SKIN} />
        <Circle cx="322" cy="157" r="7" fill={SKIN} />
        <Circle cx="280" cy="155" r="42" fill={SKIN} />
        <Path
          d="M238 168c-4-52 12-66 42-66s46 14 42 66l-2 32h-12l2-40c-2-28-12-34-30-34s-28 6-30 34l2 40h-12Z"
          fill={HAIR}
        />
        <Circle cx="267" cy="156" r="2.8" fill={HAIR} />
        <Circle cx="293" cy="156" r="2.8" fill={HAIR} />
        <Path
          d="M270 173c6 6 14 6 20 0"
          fill="none"
          stroke={HAIR}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <Circle cx="256" cy="172" r="6" fill={SKIN_SHADE} opacity="0.7" />
        <Circle cx="304" cy="172" r="6" fill={SKIN_SHADE} opacity="0.7" />

        <Path
          d="M250 123c12-16 48-16 60 0l-2 13c-12-10-44-10-56 0Z"
          fill={UNIFORM}
        />
        <Path d="M277.5 112h5v14h-5zM273 116.5h14v5h-14z" fill={VIOLET} />
      </G>

      {/* Right student */}
      <G>
        <Rect x="404" y="346" width="26" height="90" rx="13" fill={VIOLET_DARK} />
        <Rect x="434" y="346" width="26" height="90" rx="13" fill={VIOLET_DARK} />
        <Ellipse cx="414" cy="438" rx="25" ry="9" fill={UNIFORM} />
        <Ellipse cx="450" cy="438" rx="25" ry="9" fill={UNIFORM} />

        <Path
          d="M379 250c0-26 21-38 51-41 30 3 51 15 51 41l4 96c0 13-24 19-55 19s-55-6-55-19Z"
          fill={UNIFORM}
        />
        <Path d="M412 210l18 44 18-44Z" fill={VIOLET_DEEP} />
        <Path
          d="M379 346c17 9 36 13 51 13s34-4 51-13"
          fill="none"
          stroke="#e9e2ff"
          strokeWidth="3"
        />
        <Rect
          x="388"
          y="290"
          width="25"
          height="30"
          rx="5"
          fill="none"
          stroke={SKIN_SHADE}
          strokeWidth="2.5"
        />

        <Path
          d="M384 252c-14 36-16 60-6 78"
          fill="none"
          stroke={SKIN}
          strokeWidth="19"
          strokeLinecap="round"
        />
        <Path
          d="M476 252c22-20 32-44 34-68"
          fill="none"
          stroke={SKIN}
          strokeWidth="19"
          strokeLinecap="round"
        />
        <Circle cx="379" cy="334" r="10" fill={SKIN} />
        <Ellipse cx="512" cy="176" rx="11" ry="13" fill={SKIN} />

        <Circle cx="430" cy="132" r="17" fill={HAIR} />
        <Circle cx="430" cy="148" r="6" fill={VIOLET} />
        <Circle cx="392" cy="179" r="7" fill={SKIN} />
        <Circle cx="468" cy="179" r="7" fill={SKIN} />
        <Circle cx="430" cy="178" r="38" fill={SKIN} />
        <Path
          d="M392 184c-4-46 12-58 38-58s42 12 38 58l-2 28h-12l2-36c-2-24-10-30-26-30s-24 6-26 30l2 36h-12Z"
          fill={HAIR}
        />
        <Circle cx="417" cy="176" r="2.6" fill={HAIR} />
        <Circle cx="443" cy="176" r="2.6" fill={HAIR} />
        <Path
          d="M420 192c6 6 14 6 20 0"
          fill="none"
          stroke={HAIR}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <Circle cx="406" cy="191" r="5.5" fill={SKIN_SHADE} opacity="0.7" />
        <Circle cx="454" cy="191" r="5.5" fill={SKIN_SHADE} opacity="0.7" />

        <Path
          d="M402 148c12-14 44-14 56 0l-2 12c-12-10-40-10-52 0Z"
          fill={UNIFORM}
        />
        <Path d="M427.5 136h5v14h-5zM423 140.5h14v5h-14z" fill={VIOLET} />
      </G>
    </Svg>
  )
}
