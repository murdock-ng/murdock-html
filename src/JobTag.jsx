import { useParams } from "react-router";

import Job from './Job';

const JobTag = (props) => {
    const { tag, tab } = useParams();

    return (
        <Job tab={tab} url={`tag/${encodeURIComponent(tag)}`} {...props} />
    );
};

export default JobTag;
