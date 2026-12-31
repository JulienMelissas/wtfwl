import React from 'react'
import {
  Switch,
  Route,
  Redirect,
} from 'react-router-dom'

import WeatherProvider from './providers/WeatherProvider'

import Forecast from './views/forecast'
import Current from './views/current'
import PlayByPlay from './views/play-by-play'
import WeatherError from './views/error'

const Weather = ({match}) => (
  <WeatherProvider
    latitude={match.params.latitude}
    longitude={match.params.longitude}
    render={({
               fetchingWeather,
               weatherData,
               error,
               retry,
             }) =>
      fetchingWeather
        ? <p>Fetching the weather...</p>
        : error === 'invalid_location'
        ? <Redirect to='/404'/>
        : error
          ? <WeatherError retry={retry}/>
          : <Switch>
            <Route exact path="/:latitude/:longitude/forecast" component={() => <Forecast match={match} data={weatherData}/>}/>
            <Route exact path="/:latitude/:longitude/play-by-play" component={() => <PlayByPlay match={match} data={weatherData}/>}/>
            <Route path="/:latitude/:longitude/" render={() => <Current match={match} data={weatherData}/>}/>
          </Switch>
    }
  />
)

export default Weather