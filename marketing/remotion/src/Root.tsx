import "./index.css";
import { Composition } from "remotion";
import { ClibarReadmePromo } from "./Composition";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ReadmePromo16x9"
        component={ClibarReadmePromo}
        durationInFrames={300}
        fps={30}
        width={1280}
        height={720}
        defaultProps={{}}
      />
    </>
  );
};
