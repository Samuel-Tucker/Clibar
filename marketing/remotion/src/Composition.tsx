import {
  AbsoluteFill,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const segments = [
  {
    from: 0,
    durationInFrames: 90,
    src: staticFile("source/intro.mp4"),
    title: "Clibar",
    body: "A real terminal dropdown that stays one click away in your menu bar.",
    objectPosition: "72% 50%",
  },
  {
    from: 90,
    durationInFrames: 90,
    src: staticFile("source/sticky.mp4"),
    title: "Sticky When Needed",
    body: "Turn on sticky mode and keep the dropdown open while you work across apps.",
    objectPosition: "76% 50%",
  },
  {
    from: 180,
    durationInFrames: 120,
    src: staticFile("source/agent.mp4"),
    title: "Tabbed Agent Workflows",
    body: "Spin up extra tabs, rename them, and keep AI-assisted terminal work visible.",
    objectPosition: "77% 50%",
  },
];

const titleStyle: React.CSSProperties = {
  fontFamily:
    '"SF Pro Display", "SF Pro Text", -apple-system, BlinkMacSystemFont, sans-serif',
  fontSize: 54,
  fontWeight: 700,
  letterSpacing: "-0.04em",
  lineHeight: 1.02,
  color: "#f5f7fb",
  margin: 0,
  maxWidth: 480,
  textWrap: "balance",
};

const bodyStyle: React.CSSProperties = {
  fontFamily:
    '"SF Pro Text", -apple-system, BlinkMacSystemFont, sans-serif',
  fontSize: 24,
  fontWeight: 500,
  letterSpacing: "-0.02em",
  lineHeight: 1.3,
  color: "rgba(245, 247, 251, 0.88)",
  margin: "18px 0 0 0",
  maxWidth: 520,
};

const chipStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 10,
  padding: "10px 16px",
  borderRadius: 999,
  border: "1px solid rgba(255,255,255,0.18)",
  background: "rgba(12, 18, 28, 0.48)",
  boxShadow: "0 12px 30px rgba(0,0,0,0.18)",
  backdropFilter: "blur(18px)",
  color: "#c9efff",
  fontFamily:
    '"SF Pro Text", -apple-system, BlinkMacSystemFont, sans-serif',
  fontSize: 16,
  fontWeight: 650,
  letterSpacing: "0.02em",
  textTransform: "uppercase",
};

const segmentPanelStyle: React.CSSProperties = {
  position: "absolute",
  left: 64,
  bottom: 56,
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-start",
};

const dotStyle: React.CSSProperties = {
  width: 8,
  height: 8,
  borderRadius: 999,
  background: "#64d2ff",
  boxShadow: "0 0 18px rgba(100,210,255,0.65)",
};

type SegmentCardProps = {
  title: string;
  body: string;
  accent: string;
};

const SegmentCard: React.FC<SegmentCardProps> = ({ title, body, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rise = spring({
    fps,
    frame,
    config: {
      damping: 200,
      mass: 0.9,
      stiffness: 170,
    },
  });

  const opacity = interpolate(frame, [0, 8, 20], [0, 0.85, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        ...segmentPanelStyle,
        opacity,
        transform: `translateY(${22 - rise * 22}px)`,
      }}
    >
      <div style={{ ...chipStyle, color: accent }}>
        <span style={dotStyle} />
        Readme Promo
      </div>
      <div
        style={{
          marginTop: 18,
          padding: "26px 28px 28px 28px",
          borderRadius: 28,
          background:
            "linear-gradient(180deg, rgba(10,16,24,0.7) 0%, rgba(10,16,24,0.52) 100%)",
          border: "1px solid rgba(255,255,255,0.12)",
          boxShadow: "0 28px 60px rgba(0,0,0,0.28)",
          backdropFilter: "blur(26px)",
        }}
      >
        <h1 style={titleStyle}>{title}</h1>
        <p style={bodyStyle}>{body}</p>
      </div>
    </div>
  );
};

type VideoSegmentProps = {
  src: string;
  title: string;
  body: string;
  objectPosition: string;
  accent: string;
};

const VideoSegment: React.FC<VideoSegmentProps> = ({
  src,
  title,
  body,
  objectPosition,
  accent,
}) => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 90], [1.02, 1.07], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#071018" }}>
      <OffthreadVideo
        src={src}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition,
          filter: "saturate(1.04) contrast(1.03)",
          transform: `scale(${zoom})`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(90deg, rgba(4, 8, 12, 0.86) 0%, rgba(4, 8, 12, 0.52) 28%, rgba(4, 8, 12, 0.08) 62%, rgba(4, 8, 12, 0.22) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 20% 16%, rgba(100, 210, 255, 0.18), transparent 34%)",
        }}
      />
      <SegmentCard title={title} body={body} accent={accent} />
    </AbsoluteFill>
  );
};

export const ClibarReadmePromo: React.FC = () => {
  return (
    <AbsoluteFill>
      {segments.map((segment, index) => (
        <Sequence
          key={segment.title}
          from={segment.from}
          durationInFrames={segment.durationInFrames}
        >
          <VideoSegment
            src={segment.src}
            title={segment.title}
            body={segment.body}
            objectPosition={segment.objectPosition}
            accent={index === 0 ? "#c9efff" : index === 1 ? "#a8d2ff" : "#bde99d"}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
