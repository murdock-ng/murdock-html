import axios from 'axios';
import { useState, useEffect, useRef } from "react";

const jobOutputMaxHeight = "500px";

export const JobOutput = (props) => {
    const [output, setOutput] = useState(props.job.state === "running" ? props.job.output : null);
    const [isTop, setIsTop] = useState(true);
    const [isBottom, setIsBottom] = useState(false);
    const scrollableDiv = useRef(null);

    const scrollToBottom = () => {
        scrollableDiv.current.scrollTo({ top: scrollableDiv.current.scrollHeight, behavior: "smooth" });
    };

    const scrollToTop = () => {
        scrollableDiv.current.scrollTo({ top: 0, behavior: "smooth" });
    };

    const updatePosition = () => {
        const { scrollTop, scrollHeight, clientHeight } = scrollableDiv.current;
        setIsTop(scrollTop === 0);
        setIsBottom(scrollHeight - clientHeight - scrollTop < 1);
    };

    useEffect(() => {
        if (!output && props.job.output_text_url) {
            axios.get(props.job.output_text_url)
            .then(res => {
                setOutput(res.data);
            })
            .catch(error => {
                console.log(error);
            });
        } else if (props.output && props.job.state === "running") {
            setOutput(props.output);
        }
    }, [
        props.output,
        props.job.output_text_url, props.job.state,
        output
    ]);

    return (
        (output) ? (
            <div className="position-relative" style={{ maxHeight: jobOutputMaxHeight }} id={`output${props.job.uid}`}>
                <div className="bg-dark p-2 overflow-auto" style={{ maxHeight: jobOutputMaxHeight }} ref={scrollableDiv} onScroll={updatePosition}>
                    <pre className="text-white">{output}</pre>
                </div>
                <button className={`btn btn-sm position-absolute bottom-0 end-0 m-2 p-0 ${isBottom ? "invisible" : ""}`} data-bs-toggle="tooltip" data-bs-placement="top" title="Go to bottom" onClick={scrollToBottom}>
                    <i className="bi-arrow-down-square text-white"></i>
                </button>
                <button className={`btn btn-sm position-absolute top-0 end-0 m-2 p-0 ${isTop ? "invisible" : ""}`} data-bs-toggle="tooltip" data-bs-placement="bottom" title="Go to top" onClick={scrollToTop}>
                    <i className="bi-arrow-up-square text-white"></i>
                </button>
            </div>
        ) : null
    );
};
