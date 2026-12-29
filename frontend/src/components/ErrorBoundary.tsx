import { Component, type ReactNode } from 'react'
import { ErrorState } from './ui'

/** Contains an unexpected render error to the page area; the sidebar keeps working. */
type Props = { children: ReactNode; resetKey: string }
type State = { error: Error | null; resetKey: string }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, resetKey: this.props.resetKey }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  static getDerivedStateFromProps(props: Props, state: State) {
    return props.resetKey === state.resetKey ? null : { error: null, resetKey: props.resetKey }
  }
  render() {
    if (!this.state.error) return this.props.children
    return <ErrorState message={this.state.error.message} hint="Choose another page from the sidebar. Your playbook is not affected." />
  }
}
