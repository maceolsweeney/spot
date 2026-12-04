import * as stylex from '@stylexjs/stylex';
import type { StyleXStyles } from '@stylexjs/stylex';
import { useId } from 'react';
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
	const clipPrefix = useId();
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
					{d.tags.map((tag, index) => {
						const points = tag.corners.join(' ');
						const clipId = `${clipPrefix}-${index}`;
						const [x, y] = tag.corners[3] ?? [0, 0];
						const color = tag.used ? 'var(--color-icon-success)' : 'var(--color-icon-warning)';
						return (
							<g key={`${tag.id}:${points}`}>
								{/* Cut the tag out of the clip area so only the outer half of the stroke is visible. */}
								<clipPath id={clipId}>
									<path clipRule="evenodd" d={`M0 0H${d.width}V${d.height}H0Z M${points}Z`} />
								</clipPath>
								<polygon
									points={points}
									fill="none"
									stroke={color}
									strokeWidth={4}
									vectorEffect="non-scaling-stroke"
									clipPath={`url(#${clipId})`}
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
