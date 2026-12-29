import "./preloader.css";

/** Figma frame 673:9420: one loading animation for the whole app. */
export function Spinner({ size }: { size: number }) {
    return (
        <svg className="boq-spinner-ring" width={size} height={size} viewBox="0 0 70 70" fill="none" aria-hidden="true">
            <circle cx="35" cy="35" r="32" stroke="var(--link)" strokeOpacity="0.12" strokeWidth="6" />
            <circle cx="35" cy="35" r="32" stroke="var(--link)" strokeWidth="6" strokeLinecap="round" strokeDasharray="72.6 201" transform="rotate(-90 35 35)" />
        </svg>
    );
}

/** For a table, panel or dialog that is still loading. Spans only, so it is valid inside any wrapper. */
export function InlineLoader({ label }: { label?: string }) {
    return (
        <span className="boq-inline-loader" role="status" aria-label={label ? undefined : "Loading"}>
            <Spinner size={32} />
            {label ? <span>{label}</span> : null}
        </span>
    );
}

/** For a whole page: skeleton of the layout with the logo and spinner in the middle. */
export default function Preloader() {
    return (
        <div className="boq-preloader" role="status" aria-label="Loading your workspace">
            <div className="boq-preloader-rail" aria-hidden="true">
                <div className="boq-preloader-logo-box"><i /></div>
                <div>{Array.from({ length: 11 }, (_, n) => <span key={n}><i /></span>)}</div>
                <div>{Array.from({ length: 2 }, (_, n) => <span key={n}><i /></span>)}</div>
            </div>
            <div className="boq-preloader-main">
                <div className="boq-preloader-header" aria-hidden="true">
                    <i style={{ width: 38, height: 22 }} />
                    <span className="boq-preloader-push" />
                    <i style={{ width: 16, height: 16 }} />
                    <i style={{ width: 50, height: 17 }} />
                    <span className="boq-preloader-push" />
                    <i style={{ width: 83, height: 46 }} />
                    <i style={{ width: 46, height: 46 }} />
                    <i style={{ width: 46, height: 46 }} />
                </div>
                <div className="boq-preloader-title" aria-hidden="true">
                    <span>
                        <i style={{ width: 130, height: 22 }} />
                        <i style={{ width: 204, height: 19 }} />
                    </span>
                    <span className="boq-preloader-push" />
                    <i style={{ width: 107, height: 46 }} />
                    <i style={{ width: 107, height: 46 }} />
                </div>
                <div className="boq-preloader-body">
                    <span className="boq-preloader-mark">
                        <span><img src="/assets/boq-logo-small.svg" alt="" width={28} height={28} /></span>
                    </span>
                    <strong>BOQ</strong>
                    <Spinner size={70} />
                    <b>Loading your workspace...</b>
                    <small>Please wait a moment</small>
                </div>
            </div>
        </div>
    );
}
