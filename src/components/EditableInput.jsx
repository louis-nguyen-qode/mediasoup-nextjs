import React from 'react';
import PropTypes from 'prop-types';

export default class EditableInput extends React.Component {
	constructor(props) {
		super(props);

		this.state = {
			isEditing: false,
			tempValue: props.value,
		};

		this.inputRef = React.createRef();
	}

	componentDidUpdate(prevProps) {
		if (prevProps.value !== this.props.value) {
			this.setState({ tempValue: this.props.value });
		}

		if (
			this.state.isEditing &&
			this.inputRef.current &&
			document.activeElement !== this.inputRef.current
		) {
			this.setState({ isEditing: false });
		}
	}

	render() {
		const {
			value,
			propName,
			className,
			classLoading,
			classInvalid,
			editProps = {},
		} = this.props;

		const { isEditing, tempValue } = this.state;

		const displayClassName = [
			className,
			isEditing ? classLoading : '',
		]
			.filter(Boolean)
			.join(' ');

		if (isEditing) {
			return (
				<input
					ref={this.inputRef}
					type="text"
					value={tempValue}
					className={displayClassName}
					{...editProps}
					onChange={e => this.setState({ tempValue: e.target.value })}
					onBlur={() => this._handleSave()}
					onKeyDown={e => {
						if (e.key === 'Enter') {
							this._handleSave();
						} else if (e.key === 'Escape') {
							this.setState({
								isEditing: false,
								tempValue: value,
							});
						}
					}}
					autoFocus
				/>
			);
		}

		return (
			<span
				className={displayClassName}
				onClick={() => this.setState({ isEditing: true })}
				style={{ cursor: 'pointer' }}
			>
				{value}
			</span>
		);
	}

	_handleSave() {
		const { onChange } = this.props;
		const { tempValue } = this.state;

		this.setState({ isEditing: false });
		onChange({ [this.props.propName]: tempValue });
	}

	shouldComponentUpdate(nextProps, nextState) {
		if (
			nextProps.value === this.props.value &&
			nextState === this.state
		) {
			return false;
		}

		return true;
	}
}

EditableInput.propTypes = {
	value: PropTypes.string,
	propName: PropTypes.string.isRequired,
	className: PropTypes.string,
	classLoading: PropTypes.string,
	classInvalid: PropTypes.string,
	shouldBlockWhileLoading: PropTypes.bool,
	editProps: PropTypes.any,
	onChange: PropTypes.func.isRequired,
};

