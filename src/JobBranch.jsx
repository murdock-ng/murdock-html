import { useParams } from "react-router";

import Job from './Job';

const JobBranch = (props) => {
    const { branch, tab } = useParams();

    return (
        <Job tab={tab} url={`branch/${encodeURIComponent(branch)}`} {...props} />
    );
};

export default JobBranch;
