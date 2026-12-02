import * as stylex from '@stylexjs/stylex';
import type { StyleXStyles } from '@stylexjs/stylex';
import { useDetections, useImage } from '../live';
import type { Detections } from '../detections';
import { feed } from './LiveView.stylex';
import { MediaFrame } from './MediaFrame';

/** The camera's live image with tag outlines, green where the tag contributed to the pose. */
export function LiveView({ camera, rounded, xstyle }: { camera: string; rounded?: boolean; xstyle?: StyleXStyles }) {
	return <CameraImage image={useImage(camera)} detections={useDetections(camera)} rounded={rounded} xstyle={xstyle} />;
}

/** A camera image with tag outlines, green where the tag contributed to the pose. */
export function CameraImage({
	image,
	detections: d,
	rounded,
	xstyle,
}: {
	image: string | undefined;
	detections: Detections | undefined;
	rounded?: boolean;
	xstyle?: StyleXStyles;
}) {
	return (
		<MediaFrame
			ratio={d ? d.width / d.height : undefined}
			rounded={rounded}
			xstyle={xstyle}
			message={image ? undefined : 'Waiting for image'}
		>
			{image ? <img src={image} alt="" /> : null}
			{d ? (
				<svg viewBox={`0 0 ${d.width} ${d.height}`} {...stylex.props(feed.overlay)}>
					{d.tags.map((tag) => {
						const [x, y] = tag.corners[3] ?? [0, 0];
						const color = tag.used ? 'var(--color-icon-success)' : 'var(--color-icon-warning)';
						return (
							<g key={`${tag.id}:${tag.corners.join(',')}`}>
								<polygon
									points={tag.corners.join(' ')}
									fill="none"
									stroke={color}
									strokeWidth={3}
									vectorEffect="non-scaling-stroke"
								/>
								<text x={x} y={y - 8} fill={color} fontSize={d.height / 25} fontWeight={600}>
									{tag.id}
								</text>
							</g>
						);
					})}
				</svg>
			) : null}
		</MediaFrame>
	);
}
