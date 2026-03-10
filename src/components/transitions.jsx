import React from 'react';
import PropTypes from 'prop-types';

const Appear = ({ duration, children }) => (
	<div style={{ animation: `fadeIn ${duration || 1000}ms ease-in` }}>
		{children}
	</div>
);

Appear.propTypes = {
	duration: PropTypes.number,
	children: PropTypes.any,
};

export { Appear };

