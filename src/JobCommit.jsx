import { useParams } from "react-router";

import Job from './Job';

const JobCommit = (props) => {
    const { commit, tab } = useParams();

    return (
        <Job tab={tab} url={`commit/${commit}`} {...props} />
    );
};

export default JobCommit;
