import React from 'react'

class WeatherProvider extends React.Component {
  state = {
    fetchingWeather: true,
    weatherData: null,
    error: null,
  }

  // Goes up with every request, so late answers to old ones can be ignored
  requestId = 0

  getWeather = () => {
    const {latitude, longitude} = this.props
    const requestId = ++this.requestId
    const update = (state) => {
      if (requestId === this.requestId) {
        this.setState({fetchingWeather: false, ...state})
      }
    }

    this.setState({fetchingWeather: true, weatherData: null, error: null})

    fetch(`/v1/weather?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`)
      .then(response => response.json().then(body => {
        if (!response.ok) {
          throw body.error
        }
        update({weatherData: body})
      }))
      .catch(error => update({error: (error && error.code) || 'weather_unavailable'}))
  }

  componentDidMount () {
    this.getWeather()
  }

  componentDidUpdate (prevProps) {
    if (prevProps.latitude !== this.props.latitude || prevProps.longitude !== this.props.longitude) {
      this.getWeather()
    }
  }

  componentWillUnmount () {
    this.requestId++
  }

  render () {
    return this.props.render({...this.state, retry: this.getWeather})
  }
}

export default WeatherProvider
